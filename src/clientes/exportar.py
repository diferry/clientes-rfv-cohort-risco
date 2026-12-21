"""Tabelas do modelo Power BI, gravadas em saida/powerbi/*.parquet.

Divisao de trabalho: o Python entrega o que e fixo ou estatistico (safra, desconto de entrada, CLV, risco, motivos,
migracao, efeitos ajustados); o DAX calcula o que muda com o filtro (RFV na data escolhida, cohort, recortes).

uso: uv run python -m clientes.exportar   (a partir de src/, ou com src no PYTHONPATH)
"""

import re
from pathlib import Path

import numpy as np
import pandas as pd

from . import campanhas, clv, cohort, dados, desconto, migracao, novos, operacao, perdas, previsao, rfv, risco

SAIDA = Path(__file__).resolve().parents[2] / "saida" / "powerbi"
FAIXAS_ENTREGA = [
    "até 30 min",
    "30 a 45 min",
    "45 a 60 min",
    "60 a 75 min",
    "75 a 90 min",
    "90 a 120 min",
    "120 a 180 min",
]


ORDEM_SEGMENTO = {s: i for i, s in enumerate(rfv.SEGMENTOS, 1)}


def f_pedido(t: dict, posicao: pd.Timestamp) -> pd.DataFrame:
    p = t["pedidos"][t["pedidos"]["data"] <= posicao].merge(
        t["status"][["pedido_id", "situacao", "seg_total", "gargalo"]], on="pedido_id", how="left"
    )
    minutos = p["seg_total"] / 60
    ok = ~p["cancelado"] & (p["situacao"] == "Entregue") & minutos.between(5, 180)
    p["minutos_entrega"] = minutos.where(ok).round(1)
    p["faixa_entrega"] = pd.cut(p["minutos_entrega"], operacao.FAIXAS_MIN, labels=FAIXAS_ENTREGA).astype(object)
    p["ordem_faixa_entrega"] = p["faixa_entrega"].map({f: i for i, f in enumerate(FAIXAS_ENTREGA, 1)})
    p["entrega_lenta"] = (p["minutos_entrega"] > 75).where(p["minutos_entrega"].notna())
    p["com_desconto"] = p["desconto"] > 0
    p["identificado"] = p["cliente_id"].notna()
    p["entrega_lenta"] = p["entrega_lenta"].astype("boolean")
    return p.drop(columns=["seg_total"])


def d_cliente(t, c, inicio, posicao, pont) -> pd.DataFrame:
    saf = cohort.safras(c, inicio)
    ent = desconto.entrada(c, saf, posicao)
    seg = rfv.rfv(c, posicao)[["cliente_id", "segmento"]].rename(columns={"segmento": "segmento_na_posicao"})
    d = t["clientes"][["cliente_id", "nome"]].merge(
        saf[["cliente_id", "primeira", "safra", "antigo", "loja_entrada"]], on="cliente_id", how="left"
    )
    d["loja_entrada"] = d["loja_entrada"].map(t["lojas"].set_index("loja_id")["loja"])
    pc = c.sort_values(["cliente_id", "data", "pedido_id"]).groupby("cliente_id").first()
    d["entrou_com_desconto"] = d["cliente_id"].map(pc["desconto"] > 0)
    d["faixa_desconto_entrada"] = d["cliente_id"].map(
        pd.Series(desconto.faixa(pc["desconto"] / (pc["valor"] + pc["desconto"])), index=pc.index).astype(object)
    )
    d["ordem_faixa_desconto"] = d["faixa_desconto_entrada"].map({f: i for i, f in enumerate(desconto.FAIXAS, 1)})
    e = ent.set_index("cliente_id")
    d["receita_12m_entrada"] = d["cliente_id"].map(e["receita"])
    d["recomprou_12m"] = d["cliente_id"].map(e["recomprou"])
    d = d.merge(seg, on="cliente_id", how="left")
    d["segmento_na_posicao"] = d["segmento_na_posicao"].astype(object)
    d["ordem_segmento_posicao"] = d["segmento_na_posicao"].map(ORDEM_SEGMENTO)
    d = d.merge(pont[["cliente_id", "p_ativo", "compras_prev", "clv"]], on="cliente_id", how="left")
    d["safra"] = d["safra"].dt.to_timestamp()
    for col in ("antigo", "entrou_com_desconto", "recomprou_12m"):
        d[col] = d[col].astype("boolean")
    return d.rename(
        columns={"primeira": "primeira_compra", "antigo": "cliente_antigo", "compras_prev": "compras_previstas_12m"}
    )


def d_calendario(t, ini, posicao) -> pd.DataFrame:
    fim = posicao + pd.offsets.YearEnd(0)
    d = pd.DataFrame({"data": pd.date_range(ini - pd.offsets.MonthBegin(1), fim, freq="D")})
    d["ano"] = d["data"].dt.year
    d["mes_num"] = d["data"].dt.month
    nomes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
    d["mes"] = d["mes_num"].map(lambda m: nomes[m - 1])
    d["inicio_mes"] = d["data"].values.astype("datetime64[M]")
    d["ano_mes"] = d["mes"] + "/" + d["ano"].astype(str).str[2:]
    d["ordem_ano_mes"] = d["ano"] * 100 + d["mes_num"]
    dias = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
    d["dia_semana_num"] = d["data"].dt.dayofweek + 1
    d["dia_semana"] = d["dia_semana_num"].map(lambda k: dias[k - 1])
    d["fim_de_semana"] = d["dia_semana_num"] >= 5
    d["periodo_semana"] = np.where(d["fim_de_semana"], "sexta a domingo", "segunda a quinta")
    d = d.merge(t["clima"].rename(columns={"condicao": "clima", "sensacao": "sensacao_termica"}), on="data", how="left")
    return d.fillna({"clima": "Sem registro", "sensacao_termica": "Sem registro"})


def d_segmento() -> tuple[pd.DataFrame, pd.DataFrame]:
    seg = pd.DataFrame({"segmento": rfv.SEGMENTOS, "ordem": range(1, len(rfv.SEGMENTOS) + 1)})
    seg["acao_sugerida"] = seg["segmento"].map(rfv.ACAO)
    grade = pd.DataFrame(
        [(r, f, rfv.SEGMENTO_POR_NOTA.get((r, f), "Inativos")) for r in range(1, 6) for f in range(1, 6)],
        columns=["nota_recencia", "nota_frequencia", "segmento"],
    )
    return seg, grade


def d_corte_rfv() -> tuple[pd.DataFrame, pd.DataFrame]:
    """Cortes e parametros do RFV vindos de config/negocio.toml: as medidas RFV do Power BI leem daqui."""
    corte = pd.DataFrame(
        {"nota": [5, 4, 3, 2, 1], "recencia_ate": rfv.RECENCIA_ATE, "frequencia_minima": rfv.FREQUENCIA_MINIMA}
    )
    par = pd.DataFrame(
        [
            (
                "Recuperável até (dias)",
                rfv.RECUPERAVEL_ATE,
                "Sem compra além do último corte e até este limite: Recuperáveis. Acima: Inativos.",
            ),
            (
                "Janela (dias)",
                rfv.JANELA,
                "Janela da frequência e do valor, contada para trás a partir da data de posição.",
            ),
        ],
        columns=["parametro", "valor", "descricao"],
    )
    return corte, par


def f_migracao(c, ini, posicao) -> pd.DataFrame:
    ps = migracao.posicoes(posicao, ini)
    tr = migracao.transicoes(migracao.historico_posicoes(c, ps))
    tr = tr[tr["de"] != "Entrada"]
    m = (
        tr.groupby(["posicao", "de", "para"])
        .size()
        .rename("clientes")
        .reset_index()
        .rename(columns={"de": "segmento_origem", "para": "segmento_destino"})
    )
    m["ordem_origem"] = m["segmento_origem"].map(ORDEM_SEGMENTO)
    m["ordem_destino"] = m["segmento_destino"].map(ORDEM_SEGMENTO)
    return m


def f_efeitos(t, c, inicio, posicao) -> tuple[pd.DataFrame, pd.DataFrame]:
    ev = operacao.eventos(t["pedidos"], t["status"], posicao)
    dentro = operacao.efeito_dentro(ev, "faixa_min")
    bruto = ev[ev["minutos"].notna()].groupby("faixa_min", observed=True)["volta"].mean()
    ent = pd.DataFrame(
        {
            "faixa_entrega": FAIXAS_ENTREGA,
            "ordem": range(1, 8),
            "volta_60d_bruta": bruto.to_numpy(),
            "efeito_pp": dentro["efeito (p.p.)"].to_numpy(),
            "ic_5": dentro["ic 5%"].to_numpy(),
            "ic_95": dentro["ic 95%"].to_numpy(),
            "pedidos": dentro["pedidos"].to_numpy(),
        }
    )
    e = desconto.entrada(c, cohort.safras(c, inicio), posicao)
    cmp = desconto.comparar(e, n_boot=200).reset_index()
    cmp["resultado"] = cmp["resultado"].map(
        {
            "recomprou": "recomprou em 12 meses",
            "compras": "dias com compra em 12 meses",
            "receita": "receita em 12 meses (R$)",
            "desconto_total": "desconto concedido em 12 meses (R$)",
            "pct_seguintes_com_desconto": "% das compras seguintes com desconto",
        }
    )
    cmp.columns = [
        "resultado",
        "sem_bruto",
        "com_bruto",
        "sem_ajustado",
        "com_ajustado",
        "diferenca_ajustada",
        "ic_5",
        "ic_95",
    ]
    cmp.insert(1, "ordem", range(1, len(cmp) + 1))
    return ent, cmp


def f_novos(t, c, inicio, posicao) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Positivacao e permanencia dos clientes de safra (notebook 10)."""
    saf = cohort.safras(c, inicio)
    b = novos.base(c, saf, t["status"], t["clima"], posicao)
    cur = novos.chance_pelo_silencio(b)
    b["chance_positivar"] = novos.pontuar_na_janela(b, cur)
    cli = b[["cliente_id", "status", "positivou", "maduro", "dias_ate_2a", "dias_desde_1a", "chance_positivar"]].copy()
    cli["positivou"] = cli["positivou"].astype("boolean").where(cli["maduro"])
    cli = cli.drop(columns="maduro").rename(
        columns={
            "status": "status_positivacao",
            "positivou": "positivou_90d",
            "dias_ate_2a": "dias_ate_segunda",
            "dias_desde_1a": "dias_desde_primeira",
        }
    )
    jan = novos.janela_ativacao(b).join(cur["chance"].rename("chance_se_nao_voltou"), how="outer").reset_index()
    jan = jan.rename(columns={"index": "dias"})
    g = b.set_index("cliente_id")
    grupos = {
        "positivou em 90 dias": g["positivou"].map({True: "positivou", False: "não positivou"}).where(g["maduro"]),
        "desconto na entrada": g["faixa_desconto_1a"].map(
            lambda x: "sem desconto" if x == "sem desconto" else "com desconto"
        ),
        "loja de entrada": g["loja_1a"].map(t["lojas"].set_index("loja_id")["loja"]),
        "entrega da 1ª compra": g["entrega_1a"].astype(str),
    }
    curvas, resumo = novos.permanencia(c, saf, posicao, grupos)
    curvas = curvas[curvas["dias"] >= novos.JANELA].copy()  # antes do dia 90 todos estao ativos por definicao
    curvas["grupo"] = curvas["grupo"].astype(str)
    resumo["grupo"] = resumo["grupo"].astype(str)
    return cli, jan, curvas, resumo


def f_perdas(t, c, posicao, r) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series]:
    """Perda esperada por causa (SHAP) e causas operacionais testadas dentro do cliente (notebook 11)."""
    atrib = perdas.atribuir(r)
    res = perdas.resumo_causas(atrib).reset_index()
    res.insert(1, "ordem", range(1, len(res) + 1))
    ev = perdas.marcar_sem_desconto(operacao.eventos(t["pedidos"], t["status"], posicao))
    ticket = c[c["data"] > posicao - pd.Timedelta(days=365)]["valor"].mean()
    tst = perdas.testar(ev, posicao, ticket)
    tst.insert(1, "ordem", range(1, len(tst) + 1))
    tst["conclusao"] = np.where(tst["significativo"], "efeito confirmado", "sem efeito detectável")
    return res, tst, perdas.causa_principal(atrib)


def _rotulo_num(x: float, fmt: str) -> str:
    """Rotulo com virgula decimal (so no numero: "0,5 p.p.", "R$ 0,15")."""
    return re.sub(r"(\d)\.(\d)", r"\1,\2", fmt.format(x))


def f_campanhas(c, inicio, posicao) -> dict[str, pd.DataFrame]:
    """Publico calibrado por segmento (notebook 12) e as tabelas de parametro do simulador."""
    pub = campanhas.calibrar(campanhas.historia(c, campanhas.posicoes_calibracao(inicio, posicao)))
    hoje = rfv.rfv(c, posicao)["segmento"].value_counts()
    fluxo = campanhas.entradas_mensais(c, list(pd.date_range(posicao - pd.DateOffset(months=12), posicao, freq="ME")))
    f = pub.join(hoje.rename("clientes_hoje")).join(fluxo).rename_axis("segmento").reset_index()
    f["segmento"] = f["segmento"].astype(object)
    f["ordem_segmento"] = f["segmento"].map(ORDEM_SEGMENTO)
    f = f[
        [
            "segmento",
            "ordem_segmento",
            "tipo",
            "clientes_hoje",
            "entradas_por_mes",
            "chance_natural",
            "chance_min",
            "chance_max",
            "ticket",
            "valor_piso",
            "valor_teto",
            "observacoes",
        ]
    ]
    P = campanhas.P

    def param(valores, fmt, padrao):
        return pd.DataFrame(
            {
                "rotulo": [_rotulo_num(v, fmt) for v in valores],
                "valor": [float(v) for v in valores],
                "ordem": range(1, len(valores) + 1),
                "padrao": [v == padrao for v in valores],
            }
        )

    teste = campanhas.desenho_do_teste(pub, fluxo)
    teste["segmento"] = teste["segmento"].astype(object)
    teste["ordem_segmento"] = teste["segmento"].map(ORDEM_SEGMENTO)
    teste["uplift"] = teste["uplift_pp"].map(lambda u: _rotulo_num(u, "{:g} p.p."))
    return {
        "fPublicoCampanha": f,
        "fTesteCampanha": teste,
        "dUplift": param(campanhas.UPLIFTS, "{:g} p.p.", P["uplift_cupom"]),
        "dDesconto": param(campanhas.DESCONTOS, "{:.0%}", P["desconto"]),
        "dCustoContato": param(campanhas.CUSTOS, "R$ {:.2f}", P["custo_contato"]),
        "dMargem": param(campanhas.MARGENS, "{:.0%}", P["margem"]),
        "dValorVolta": pd.DataFrame(
            {
                "rotulo": ["piso: só a compra da volta", "teto: 12 meses de quem volta"],
                "valor": ["piso", "teto"],
                "ordem": [1, 2],
                "padrao": [True, False],
            }
        ),
        "dUpliftEixo": pd.DataFrame({"uplift_pp": np.arange(0, 20.5, 0.5)}),
    }


def f_previsao(c, ini, inicio, posicao) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Previsao da carteira por ritmo x cenario x meses (notebook 13) e o backtest das previsoes passadas."""
    ps = previsao.posicoes_mensais(ini, posicao)
    segs = previsao.segmentos(c, ps)
    trims = previsao.trimestres(c, segs)
    ticket = campanhas.calibrar(campanhas.historia(c, campanhas.posicoes_calibracao(inicio, posicao)))["ticket"]
    tb = previsao.tabela(segs[posicao].value_counts(), trims, ticket)
    # mes 0: a situacao de hoje (base ativa e receita do ultimo trimestre), igual em todos os cenarios
    ini_q = (posicao - pd.DateOffset(months=previsao.MESES)) + pd.offsets.MonthEnd(0)
    hoje_base = float(segs[posicao].isin(rfv.ATIVOS).sum())
    hoje_rec = float(c[(c["data"] > ini_q) & (c["data"] <= posicao)]["valor"].sum())
    zero = tb[tb["meses"] == previsao.MESES][["ritmo", "cenario", "trimestres_de_calibragem"]].assign(
        meses=0,
        base_ativa=hoje_base,
        base_ativa_p10=hoje_base,
        base_ativa_p90=hoje_base,
        receita=hoje_rec,
        receita_p10=hoje_rec,
        receita_p90=hoje_rec,
    )
    tb = pd.concat([zero, tb], ignore_index=True).fillna(0.0).sort_values(["ritmo", "cenario", "meses"])
    tb["ordem_cenario"] = tb["cenario"].map({cn.nome: i for i, cn in enumerate(previsao.cenarios(), 1)})
    tb["ordem_ritmo"] = tb["ritmo"].map({r: i for i, r in enumerate(previsao.RITMOS, 1)})
    tb["horizonte"] = np.where(tb["meses"] == 0, "hoje", tb["meses"].astype(int).astype(str) + " meses")
    origens = [p for p in ps if p < posicao]
    bt = previsao.backtest(c, segs, trims, origens, passos=previsao.HORIZONTE)
    bt = bt[bt["trimestres_de_treino"] >= 3].reset_index(drop=True)
    return tb, bt


def main() -> None:
    t = dados.carregar()
    ini, inicio, pos = dados.periodo(t["pedidos"])
    c = dados.compras(t["pedidos"][t["pedidos"]["data"] <= pos])
    pont, _ = clv.pontuar(c, pos)
    r = risco.pontuar_atual(t["pedidos"], t["status"], c, ini, pos, pont)
    r = r.merge(rfv.rfv(c, pos)[["cliente_id", "segmento"]], on="cliente_id", how="left")
    res_causa, tst_causa, principal = f_perdas(t, c, pos, r)
    r = r.join(principal, on="cliente_id")
    seg, grade = d_segmento()
    corte, par = d_corte_rfv()
    ent, cmp = f_efeitos(t, c, inicio, pos)
    nov_cli, nov_jan, nov_curvas, nov_resumo = f_novos(t, c, inicio, pos)
    tabelas = {
        "fPedido": f_pedido(t, pos),
        "dCliente": d_cliente(t, c, inicio, pos, pont).merge(nov_cli, on="cliente_id", how="left"),
        "dCalendario": d_calendario(t, ini, pos),
        "dLoja": t["lojas"],
        "dSegmento": seg,
        "dGradeRFV": grade,
        "dCorteRFV": corte,
        "dParametroRFV": par,
        "fRiscoCliente": r[
            [
                "cliente_id",
                "p_abandono",
                "p_boosting",
                "p_sem_compra",
                "clv",
                "valor_em_jogo",
                "perda_esperada",
                "faixa_risco",
                "faixa_valor",
                "quintil_valor",
                "acao",
                "motivos",
                "recencia",
                "compras_365",
                "posicao",
                "segmento",
                "causa_principal",
            ]
        ].assign(
            segmento=lambda d: d["segmento"].astype(object),
            faixa_risco=lambda d: d["faixa_risco"].astype(object),
            faixa_valor=lambda d: d["faixa_valor"].astype(object),
            ordem_segmento=lambda d: d["segmento"].map(ORDEM_SEGMENTO),
            ordem_risco=lambda d: d["faixa_risco"].map({k: i for i, k in enumerate(risco.ROTULOS_RISCO, 1)}),
        ),
        "fMigracaoSegmento": f_migracao(c, ini, pos),
        "fEfeitoEntrega": ent,
        "fComparacaoCupom": cmp,
        "fCausaPerda": res_causa,
        "fCausaTestada": tst_causa,
        **f_campanhas(c, inicio, pos),
        **dict(zip(["fPrevisaoCarteira", "fBacktestCarteira"], f_previsao(c, ini, inicio, pos), strict=True)),
        "fJanelaPositivacao": nov_jan,
        "fPermanencia": nov_curvas,
        "fPermanenciaResumo": nov_resumo,
        "dMesesDesdeSafra": pd.DataFrame({"meses_desde_safra": np.arange(0, 24)}),
    }
    SAIDA.mkdir(parents=True, exist_ok=True)
    for nome, df in tabelas.items():
        df.to_parquet(SAIDA / f"{nome}.parquet", index=False)
        print(f"{nome:20s} {len(df):>8,} linhas")
    # dados das telas HTML (um JSON por tela), lidos dos parquets que acabaram de ser gravados
    from . import telas

    for p in telas.gravar():
        print(f"{p.name:20s} {p.stat().st_size:>8,} bytes")


if __name__ == "__main__":
    main()
