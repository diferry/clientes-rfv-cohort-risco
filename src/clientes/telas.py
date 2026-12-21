"""Dados das telas HTML do Power BI: um JSON por tela, montado dos parquets de saida/powerbi.

As telas HTML (tools/html) recebem um retrato dos dados na data de posicao, embutido nas medidas pelo gerador do PBIP.
As paginas nativas do relatorio leem as mesmas tabelas pelo modelo; aqui so se resume o que cada tela precisa desenhar.
uso: uv run python -m clientes.telas  (o clientes.exportar tambem chama no fim)
"""

import json
from pathlib import Path

import pandas as pd

from clientes import campanhas, cesta, cohort, dados, fidelidade, jornada, metas, rfv
from clientes.config import CFG

RAIZ = Path(__file__).resolve().parents[2]
PASTA = RAIZ / "saida" / "powerbi"
SAIDA = PASTA / "telas"
EMPRESA = "Churras Brasa"
MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]


def ler(nome: str) -> pd.DataFrame:
    return pd.read_parquet(PASTA / f"{nome}.parquet")


def r(v, casas: int = 4):
    """Numero enxuto para o JSON (o texto vai inteiro para dentro de uma medida DAX)."""
    if v is None or pd.isna(v):
        return None
    return round(float(v), casas)


def comum() -> dict:
    pos = ler("fRiscoCliente")["posicao"].max()
    return {"empresa": EMPRESA, "pos": pos.strftime("%d/%m/%Y")}


def capa() -> dict:
    ped = ler("fPedido")
    ok = ped[~ped["cancelado"]]
    pub = ler("fPublicoCampanha").sort_values("ordem_segmento")
    risco = ler("fRiscoCliente")
    ini, fim = ok["data"].min(), ok["data"].max()
    return {
        "periodo": f"{MESES[ini.month - 1]}/{ini:%y} a {MESES[fim.month - 1]}/{fim:%y}",
        "pedidos": len(ok),
        "identificados": r(ok["identificado"].mean()),
        "clientes": int(pub["clientes_hoje"].sum()),
        "ativos": int(pub.loc[pub["segmento"].isin(rfv.ATIVOS), "clientes_hoje"].sum()),
        "perda": r(risco["perda_esperada"].round(1).sum(), 1),  # mesma conta da lista da tela Risco
        "risco_n": len(risco),
        "seg": [[s, int(n)] for s, n in zip(pub["segmento"], pub["clientes_hoje"], strict=True)],
    }


def perfis() -> dict:
    """Perfil de negocio de cada segmento (config/negocio.toml), na ordem de rfv.CAMPOS_PERFIL."""
    return {s: [rfv.PERFIS[s][k] for k in rfv.CAMPOS_PERFIL] for s in rfv.SEGMENTOS}


def camp() -> dict:
    pub = ler("fPublicoCampanha").sort_values("ordem_segmento")
    acao = rfv.ACAO
    k = CFG["campanha"]
    return {
        "perfis": perfis(),
        "bcg": bcg(),
        "par": {
            "margem": k["margem"],
            "custo": k["custo_contato"],
            "desconto": k["desconto"],
            "up_contato": k["uplift_contato"],
            "up_cupom": k["uplift_cupom"],
        },
        # nome, tipo, clientes hoje, chance natural, minima, maxima, ticket, valor piso, valor teto, observacoes,
        # entradas por mes, acao sugerida
        "seg": [
            [
                x.segmento,
                x.tipo,
                int(x.clientes_hoje),
                r(x.chance_natural),
                r(x.chance_min),
                r(x.chance_max),
                r(x.ticket, 2),
                r(x.valor_piso, 2),
                r(x.valor_teto, 2),
                int(x.observacoes),
                r(x.entradas_por_mes, 1),
                acao.get(x.segmento, ""),
            ]
            for x in pub.itertuples()
        ],
    }


_BASE: dict = {}


def base() -> dict:
    """Compras validas, inicio da analise e posicao (lidas uma vez): RFV e cohort precisam do grao de pedido."""
    if not _BASE:
        t = dados.carregar()
        _, inicio, pos = dados.periodo(t["pedidos"])
        _BASE.update(c=dados.compras(t["pedidos"][t["pedidos"]["data"] <= pos]), inicio=inicio, pos=pos, t=t)
    return _BASE


def rotulo_mes(p) -> str:
    return f"{MESES[p.month - 1]}/{p:%y}"


def rfv_tela() -> dict:
    b = base()
    c, pos = b["c"], b["pos"]
    tab = rfv.rfv(c, pos)
    res = rfv.resumo_segmentos(tab)
    acao = rfv.ACAO
    ativos = tab[tab["segmento"].isin(rfv.ATIVOS)]
    tk = ativos.groupby("segmento", observed=True)["ticket"].mean()
    # grade 5 x 5 da base ativa: [nota de recencia, nota de frequencia, clientes, valor 12 meses]
    g = ativos.groupby(["nota_r", "nota_f"]).agg(n=("cliente_id", "size"), v=("valor", "sum")).reset_index()
    grade = [[int(x.nota_r), int(x.nota_f), int(x.n), r(x.v, 0)] for x in g.itertuples()]
    # cubo R x F x ticket (nota de ticket por quintil): base das tres barras que filtram a regua
    nv = ativos["nota_v"].fillna(0).astype(int)
    cb = (
        ativos.assign(nota_v=nv)
        .groupby(["nota_r", "nota_f", "nota_v"])
        .agg(n=("cliente_id", "size"), v=("valor", "sum"))
    )
    cubo = [[int(a), int(f), int(v), int(x.n), r(x.v, 0)] for (a, f, v), x in cb.iterrows()]
    # faixa de ticket de cada nota (menor e maior ticket do quintil)
    fx = ativos.assign(nota_v=nv).groupby("nota_v")["ticket"].agg(["min", "max"])
    cortes_ticket = [[int(k), r(x["min"], 2), r(x["max"], 2)] for k, x in fx.iterrows() if k > 0]
    # 24 fins de mes: clientes por segmento (base da evolucao)
    fins = pd.date_range(end=pos, periods=24, freq="ME")
    evo = []
    for p in fins:
        cont = rfv.rfv(c, p)["segmento"].value_counts()
        evo.append([int(cont.get(s, 0)) for s in rfv.SEGMENTOS])
    ped = ler("fPedido")
    ok = ped[~ped["cancelado"]]
    return {
        "cortes": {
            "recencia": rfv.RECENCIA_ATE,
            "frequencia": rfv.FREQUENCIA_MINIMA,
            "recuperavel": rfv.RECUPERAVEL_ATE,
            "janela": rfv.JANELA,
        },
        "nomes": rfv.SEGMENTOS,
        "por_nota": [[a, f, s] for (a, f), s in rfv.SEGMENTO_POR_NOTA.items()],
        # nome, clientes, valor 12 meses, recencia media, frequencia media, ticket medio, acao sugerida
        "seg": [
            [
                s,
                int(res.loc[s, "clientes"]),
                r(res.loc[s, "valor_12m"], 0),
                r(res.loc[s, "recencia_media"], 1),
                r(res.loc[s, "frequencia_media"], 2),
                r(tk.get(s), 2),
                acao.get(s, ""),
            ]
            for s in rfv.SEGMENTOS
        ],
        "grade": grade,
        "cubo": cubo,
        "cortes_ticket": cortes_ticket,
        "perfis": perfis(),
        "meses": [rotulo_mes(p) for p in fins],
        "evo": evo,
        "identificados": r(ok["identificado"].mean()),
    }


def coh() -> dict:
    b = base()
    saf = cohort.safras(b["c"], b["inicio"])
    ativ = cohort.atividade(b["c"], saf)
    lojas = ler("dLoja").set_index("loja_id")["loja"]
    ultima = b["pos"].to_period("M")

    m_todas = cohort.matriz(ativ)
    safras = list(m_todas.index)
    por_loja = {}
    for lid, nome in lojas.items():
        ids = saf.loc[saf["loja_entrada"] == lid, "cliente_id"]
        m = cohort.matriz(ativ[ativ["cliente_id"].isin(ids)]).reindex(index=safras, columns=m_todas.columns)
        por_loja[nome] = [[None if pd.isna(v) else int(v) for v in row] for row in m.values]
    val = cohort.matriz(ativ, "valor").reindex(index=safras, columns=m_todas.columns)
    nov = saf[~saf["antigo"]]
    desc = nov.groupby("safra")["desconto_entrada"].apply(lambda s: (s > 0).mean()).reindex(safras)
    return {
        "safras": [rotulo_mes(s.to_timestamp()) for s in safras],
        # meses que cada safra ja viveu ate a posicao (o resto da linha ainda nao aconteceu)
        "idade": [(ultima - s).n for s in safras],
        "todas": [[None if pd.isna(v) else int(v) for v in row] for row in m_todas.values],
        "lojas": por_loja,
        "valor": [[None if pd.isna(v) else r(v, 0) for v in row] for row in val.values],
        "desc": [r(v, 3) for v in desc],
        "antigos": int(saf["antigo"].sum()),
    }


def novos() -> dict:
    jan = ler("fJanelaPositivacao").sort_values("dias")
    perm = ler("fPermanencia").sort_values("dias")
    res = ler("fPermanenciaResumo")
    cli = ler("dCliente")
    na = cli[cli["status_positivacao"] == "na janela"].sort_values("chance_positivar", ascending=False)
    dec = cli[cli["positivou_90d"].notna()]
    curvas = {}
    for (rec, grp), d in perm.groupby(["recorte", "grupo"], sort=False):
        curvas.setdefault(rec, []).append([grp, [r(v, 4) for v in d["sobrevivencia"]]])
    return {
        "jan": [
            [int(x.dias), r(x.pct_das_segundas), r(x.pct_dos_novos), r(x.chance_se_nao_voltou)]
            for x in jan.itertuples()
        ],
        "dias_perm": [int(v) for v in sorted(perm["dias"].unique())],
        "curvas": curvas,
        "resumo": [
            [
                x.recorte,
                x.grupo,
                int(x.clientes),
                r(x.dias_de_vida_1o_ano, 1),
                r(x.ativos_em_6_meses),
                r(x.ativos_em_1_ano),
            ]
            for x in res.itertuples()
        ],
        "positiva_90": r(dec["positivou_90d"].astype(float).mean()),
        "decididos": len(dec),
        "mediana_segunda": r(cli["dias_ate_segunda"].median(), 0),
        "na_janela": len(na),
        "esperadas": r(na["chance_positivar"].sum(), 1),
        # nome, loja de entrada, dias desde a primeira compra, chance de positivar
        "lista": [
            [x.nome, x.loja_entrada, int(x.dias_desde_primeira), r(x.chance_positivar, 3)] for x in na.itertuples()
        ],
        "funil": funil(),
    }


def funil() -> dict:
    """Funil de positivacao das safras com 12 meses de observacao (clientes.jornada)."""
    b = base()
    f = jornada.funil(b["c"], b["inicio"], b["pos"])
    # etapa, dias com compra, clientes, mediana de dias ate chegar, % do total, % da etapa anterior
    return {
        "etapas": [
            [
                x.etapa,
                int(x.dias_com_compra),
                int(x.clientes),
                r(x.dias_ate_chegar, 0),
                r(x.pct_do_total),
                r(x.pct_da_anterior),
            ]
            for x in f.itertuples()
        ],
        "observacao": jornada.OBSERVACAO,
    }


def risco_tela() -> dict:
    rc = ler("fRiscoCliente").sort_values("perda_esperada", ascending=False)
    nomes = ler("dCliente").set_index("cliente_id")["nome"]
    fr = ["muito baixo", "baixo", "médio", "alto", "muito alto"]
    acoes = sorted(rc["acao"].unique())
    causas = list(ler("fCausaPerda").sort_values("ordem")["causa"])
    return {
        "faixas": fr,
        "acoes": acoes,
        "causas": causas,
        # nome, segmento, prob. de abandono, valor em jogo, perda esperada, faixa de risco, faixa de valor, acao, causa,
        # motivos, recencia, compras em 365 dias
        "cli": [
            [
                nomes.get(x.cliente_id, ""),
                x.segmento,
                r(x.p_abandono, 3),
                r(x.valor_em_jogo, 0),
                r(x.perda_esperada, 1),
                fr.index(x.faixa_risco),
                fr.index(x.faixa_valor),
                acoes.index(x.acao),
                causas.index(x.causa_principal),
                x.motivos,
                int(x.recencia),
                int(x.compras_365),
            ]
            for x in rc.itertuples()
        ],
    }


def perdas() -> dict:
    cp = ler("fCausaPerda").sort_values("ordem")
    ct = ler("fCausaTestada").sort_values("ordem")
    rc = ler("fRiscoCliente")
    acoes = sorted(rc["acao"].unique())
    causas = list(cp["causa"])
    pv = rc.pivot_table(index="causa_principal", columns="acao", values="perda_esperada", aggfunc="sum").reindex(
        index=causas, columns=acoes
    )
    return {
        "causas": [
            [
                x.causa,
                r(x.perda_atribuida, 0),
                r(x.pct_da_perda),
                int(x.clientes_com_causa_principal),
                bool(x.operacional),
            ]
            for x in cp.itertuples()
        ],
        "acoes": acoes,
        "cruz": [[None if pd.isna(v) else r(v, 0) for v in row] for row in pv.values],
        "total": r(rc["perda_esperada"].round(1).sum(), 1),  # mesma conta da lista da tela Risco
        "clientes": len(rc),
        # causa, diferenca bruta, efeito dentro do cliente, ic 5%, ic 95%, significativo, pedidos 12m, voltas perdidas,
        # receita perdida, conclusao
        "testes": [
            [
                x.causa,
                r(x.diferenca_bruta, 2),
                r(x.efeito_dentro, 2),
                r(x.ic_5, 2),
                r(x.ic_95, 2),
                bool(x.significativo),
                int(x.pedidos_12m),
                r(x.voltas_perdidas_12m, 1),
                r(x.receita_perdida_12m, 0),
                x.conclusao,
            ]
            for x in ct.itertuples()
        ],
    }


def prev() -> dict:
    pc = ler("fPrevisaoCarteira").sort_values(["ordem_ritmo", "ordem_cenario", "meses"])
    bt = ler("fBacktestCarteira").sort_values(["origem", "meses"])
    ritmos = list(dict.fromkeys(pc["ritmo"]))
    cens = list(pc.sort_values("ordem_cenario")["cenario"].drop_duplicates())
    lin = {}
    for x in pc.itertuples():
        lin.setdefault(x.ritmo, {}).setdefault(x.cenario, []).append(
            [
                int(x.meses),
                r(x.base_ativa, 0),
                r(x.base_ativa_p10, 0),
                r(x.base_ativa_p90, 0),
                r(x.receita, 0),
                r(x.receita_p10, 0),
                r(x.receita_p90, 0),
                r(x.custo_acumulado, 0),
                r(x.resultado, 0),
                r(x.receita_acumulada, 0),
                r(x.base_ativa_a_mais, 0),
            ]
        )
    return {
        "ritmos": ritmos,
        "cens": cens,
        "calib": {x.ritmo: int(x.trimestres_de_calibragem) for x in pc.drop_duplicates("ritmo").itertuples()},
        # por ritmo e cenario: [meses, base, base p10, base p90, receita do trimestre, p10, p90, custo acumulado,
        # resultado acumulado, receita acumulada, base a mais]
        "lin": lin,
        "bt": [
            [
                rotulo_mes(x.origem),
                int(x.meses),
                r(x.base_ativa_prevista, 0),
                int(x.base_ativa_real),
                r(x.erro_base),
                r(x.erro_receita),
            ]
            for x in bt.itertuples()
        ],
    }


def desc() -> dict:
    cli = ler("dCliente")
    m = cli[cli["receita_12m_entrada"].notna()]
    g = (
        m.groupby(["ordem_faixa_desconto", "faixa_desconto_entrada"])
        .agg(n=("cliente_id", "size"), rec=("receita_12m_entrada", "mean"), volta=("recomprou_12m", "mean"))
        .reset_index()
        .sort_values("ordem_faixa_desconto")
    )
    cmp = ler("fComparacaoCupom").sort_values("ordem")
    return {
        "clientes": len(m),
        "com_desc": r(m["entrou_com_desconto"].mean()),
        "receita": r(m["receita_12m_entrada"].mean(), 2),
        "volta": r(m["recomprou_12m"].astype(float).mean()),
        # faixa, clientes, receita 12 meses por cliente, recompra em 12 meses
        "faixas": [[x.faixa_desconto_entrada, int(x.n), r(x.rec, 2), r(x.volta)] for x in g.itertuples()],
        # resultado, sem (bruto), com (bruto), sem (ajustado), com (ajustado), diferenca ajustada, ic 5%, ic 95%
        "cmp": [
            [
                x.resultado,
                r(x.sem_bruto),
                r(x.com_bruto),
                r(x.sem_ajustado),
                r(x.com_ajustado),
                r(x.diferenca_ajustada),
                r(x.ic_5),
                r(x.ic_95),
            ]
            for x in cmp.itertuples()
        ],
    }


def oper() -> dict:
    ped = ler("fPedido")
    cal = ler("dCalendario")[["data", "periodo_semana"]]
    lojas = ler("dLoja").sort_values("loja_id")
    ent = ped[ped["minutos_entrega"].notna() & ~ped["cancelado"]].merge(cal, on="data", how="left")
    ef = ler("fEfeitoEntrega").sort_values("ordem")
    periodos = ["segunda a quinta", "sexta a domingo"]
    gargalos = ["Cozinha", "Espera Motoboy", "Entrega"]
    ped["mes"] = ped["data"].dt.to_period("M")
    ent["mes"] = ent["data"].dt.to_period("M")
    meses = sorted(ent["mes"].unique())[-24:]

    def resumo(e, p):
        lenta = e[e["entrega_lenta"].fillna(False).astype(bool)]
        return {
            "tempo": r(e["minutos_entrega"].mean(), 1),
            "lenta": r(e["entrega_lenta"].astype(float).mean()),
            "cancel": r(p["cancelado"].mean()),
            "pedidos": len(e),
            "per": [r(e.loc[e["periodo_semana"] == q, "entrega_lenta"].astype(float).mean()) for q in periodos],
            "garg": [int((lenta["gargalo"] == g).sum()) for g in gargalos],
            "serie": [r(e.loc[e["mes"] == m, "minutos_entrega"].mean(), 1) for m in meses],
            "serie_lenta": [r(e.loc[e["mes"] == m, "entrega_lenta"].astype(float).mean()) for m in meses],
        }

    out = {"Todas": resumo(ent, ped)}
    for x in lojas.itertuples():
        out[x.loja] = resumo(ent[ent["loja_id"] == x.loja_id], ped[ped["loja_id"] == x.loja_id])
    return {
        "periodos": periodos,
        "gargalos": gargalos,
        "meses": [rotulo_mes(m.to_timestamp()) for m in meses],
        "lojas": out,
        # faixa, volta em 60 dias (bruta), efeito dentro do cliente (p.p.), ic 5%, ic 95%, pedidos
        "efeito": [
            [x.faixa_entrega, r(x.volta_60d_bruta), r(x.efeito_pp, 2), r(x.ic_5, 2), r(x.ic_95, 2), int(x.pedidos)]
            for x in ef.itertuples()
        ],
    }


def mig() -> dict:
    m = ler("fMigracaoSegmento")
    pos = sorted(m["posicao"].unique())
    return {
        "nomes": rfv.SEGMENTOS,
        "tris": [rotulo_mes(pd.Timestamp(p)) for p in pos],
        # indice da posicao, origem, destino, clientes (de um trimestre para o seguinte, terminando na posicao)
        "tr": [
            [pos.index(x.posicao), int(x.ordem_origem) - 1, int(x.ordem_destino) - 1, int(x.clientes)]
            for x in m.itertuples()
        ],
        "traj": trajetoria(),
    }


def trajetoria() -> dict:
    """Sankey: porta de entrada (com ou sem cupom) e situacao aos 3, 6 e 12 meses (clientes.jornada)."""
    b = base()
    t = jornada.trajetoria(b["c"], b["inicio"], b["pos"])
    etapas = ["Entrada"] + [m for m, _ in jornada.MARCOS]
    estados = {"Entrada": ["Com cupom", "Sem cupom"]} | {m: jornada.ESTADOS for m, _ in jornada.MARCOS}
    return {
        "etapas": etapas,
        "estados": [estados[e] for e in etapas],
        # indice da etapa de origem, indice do estado de origem, indice do estado de destino (na etapa seguinte), clientes
        "fluxos": [
            [
                etapas.index(x.de_etapa),
                estados[x.de_etapa].index(x.de),
                estados[x.para_etapa].index(x.para),
                int(x.clientes),
            ]
            for x in t.itertuples()
        ],
    }


def bcg() -> dict:
    """Matriz de valor (frequencia x ticket) dos ativos com 2 ou mais compras: pontos, medianas e quadrantes."""
    b = base()
    a, mf, mt = campanhas.quadrantes(rfv.rfv(b["c"], b["pos"]))
    q = campanhas.QUADRANTES
    g = a.groupby("quadrante").agg(n=("cliente_id", "size"), v=("valor", "sum"))
    cfg = CFG["quadrantes"]
    return {
        "mf": mf,
        "mt": r(mt, 2),
        # frequencia (dias com compra em 12 meses), ticket, valor 12 meses, indice do segmento, indice do quadrante
        "pontos": [
            [int(x.frequencia), r(x.ticket, 1), r(x.valor, 0), rfv.SEGMENTOS.index(x.segmento), q.index(x.quadrante)]
            for x in a.itertuples()
        ],
        # nome, regra, quem, campanha, clientes, valor 12 meses
        "quad": [
            [
                n,
                cfg[n]["regra"],
                cfg[n]["quem"],
                cfg[n]["campanha"],
                int(g.loc[n, "n"]) if n in g.index else 0,
                r(g.loc[n, "v"], 0) if n in g.index else 0,
            ]
            for n in q
        ],
    }


def metas_tela() -> dict:
    """Termometro do mes, projecao de 3 meses por grupo, plano otimo e metas (clientes.metas)."""
    b = base()
    s = metas.serie(b["c"], b["inicio"], b["pos"])
    h = s.iloc[-metas.HIST :]
    pr = metas.projetar(s)
    pl = metas.otimizar(ler("fPublicoCampanha"))
    mt = metas.metas(s, pl).set_index("indicador")
    bt = metas.backtest(s).groupby("grupo")[["erro_ets", "erro_ingenuo"]].mean()
    return {
        # erro medio da projecao feita no passado (3 meses a frente): ETS e a media dos 3 ultimos meses
        "bt": {g: [r(bt.loc[g, "erro_ets"]), r(bt.loc[g, "erro_ingenuo"])] for g in metas.GRUPOS},
        "meses": [rotulo_mes(m.to_timestamp()) for m in h.index],
        # serie de 12 meses de cada indicador (captacao, positivacao, retencao, recuperacao)
        "ind": {i: [r(v) for v in h[i]] for i in metas.INDICADORES},
        # base (mediana), melhor mes, meta ideal, meta usada, origem da meta, valor atual, mes do valor atual
        "metas": {
            i: [
                r(x.base),
                r(x.melhor),
                r(x.ideal),
                r(x.meta),
                x.origem,
                r(x.atual),
                rotulo_mes(pd.Period(x.mes_atual).to_timestamp()),
            ]
            for i, x in mt.iterrows()
        },
        # receita de 12 meses por grupo e projecao dos 3 seguintes: media, p10, p90, custo do desconto
        "grupos": metas.GRUPOS,
        "hist": {g: [r(v, 0) for v in h[f"receita_{g}"]] for g in metas.GRUPOS},
        "proj_meses": [rotulo_mes(m.to_timestamp()) for m in sorted(pr["mes"].unique())],
        "proj": {
            g: [
                [r(x.receita, 0), r(x.receita_p10, 0), r(x.receita_p90, 0), r(x.custo_desconto, 0)]
                for x in pr[pr["grupo"] == g].itertuples()
            ]
            for g in metas.GRUPOS
        },
        "taxa_desconto": {g: r(pr[pr["grupo"] == g]["taxa_desconto"].iloc[0]) for g in metas.GRUPOS},
        "saidas": [r(v, 0) for v in h["saidas"]],
        # segmento, tipo, acao, clientes, clientes alvo, custo, voltas a mais, margem a mais, resultado
        "plano": [
            [
                x.segmento,
                x.tipo,
                x.acao,
                int(x.clientes),
                r(x.clientes_alvo, 0),
                r(x.custo, 1),
                r(x.voltas_a_mais, 1),
                r(x.margem_a_mais, 1),
                r(x.resultado, 1),
            ]
            for x in pl.itertuples()
        ],
        "orcamento": metas.M.get("orcamento", 1000.0),
        "par": {
            "margem": CFG["campanha"]["margem"],
            "custo": CFG["campanha"]["custo_contato"],
            "up_contato": CFG["campanha"]["uplift_contato"],
            "up_cupom": CFG["campanha"]["uplift_cupom"],
            "desconto": CFG["campanha"]["desconto"],
        },
    }


def cesta_tela() -> dict:
    """Cesta e cross-sell (clientes.cesta): regras de associacao, anexo de bebida por segmento e a 1a compra dos novos."""
    b = base()
    t, pos = b["t"], b["pos"]
    c = cesta.cestas(t["pedidos"], t["itens"], pos)
    ax = cesta.anexo(c)

    def pares(rg, n):
        # um sentido por par: o de maior confianca (X -> Y le-se "quem leva X leva Y em c% dos pedidos")
        rg = rg.assign(par=rg.apply(lambda x: frozenset((x["x"], x["y"])), axis=1))
        rg = rg.sort_values("confianca", ascending=False).drop_duplicates("par").sort_values("lift", ascending=False)
        return [[x.x, x.y, int(x.pedidos), r(x.suporte), r(x.confianca), r(x.lift, 2)] for x in rg.head(n).itertuples()]

    tab = rfv.rfv(b["c"], pos)
    sg = cesta.por_segmento(c, tab, rfv.SEGMENTOS)
    cats = pd.Series([k for ks in c["categorias"] for k in ks]).value_counts() / len(c)
    pc = cesta.primeira_compra(b["c"], t["itens"], b["inicio"], pos)
    pb = pc.attrs["bebida"]
    return {
        "pedidos": len(c),
        "itens": r(c["produtos"].map(len).mean(), 2),
        "dois_mais": r((c["produtos"].map(len) >= 2).mean()),
        "anexo": {k: r(v, 4) for k, v in ax.items()},
        "cats": [[k, r(v)] for k, v in cats.items()],
        "regras": pares(cesta.regras(c), 10),
        "regras_cat": pares(cesta.regras(c, "categorias", 0.002), 8),
        "seg": [
            [
                x.segmento,
                int(x.pedidos),
                int(x.clientes),
                r(x.ticket, 2),
                r(x.anexo_bebida),
                r(x.anexo_extra),
                x.top,
                x.top2,
                r(x.receita_a_mais, 0),
            ]
            for x in sg.itertuples()
        ],
        "alvo": r(sg.attrs["alvo"]),
        "extra_bebida": r(sg.attrs["extra_bebida"], 2),
        "primeira": [[k, int(x.clientes), r(x.voltaram)] for k, x in pc.head(8).iterrows()],
        "primeira_base": r(pc.attrs["base"]),
        "primeira_n": int(pc.attrs["n"]),
        "primeira_bebida": [[int(pb.loc[k, "size"]), r(pb.loc[k, "mean"])] for k in (False, True)],
        "suporte_min": cesta.PAR["suporte_min"],
    }


def fid_tela() -> dict:
    """Fidelidade e engajamento (clientes.fidelidade): onde falta identificacao e o simulador do brinde progressivo."""
    b = base()
    i = fidelidade.identificacao(b["t"]["pedidos"], b["pos"])
    pg = fidelidade.programa(b["c"], b["pos"])
    h = pg["hist"]
    return {
        "tipos": [[k, int(x.pedidos), r(x.ident), r(x.ticket, 2)] for k, x in i["tipos"].iterrows()],
        "ident": r(i["ident"]),
        "ident_meses": [[rotulo_mes(m.to_timestamp()), r(v)] for m, v in i["meses"].items()],
        "por_pp": {k: r(v, 1) for k, v in i["por_pp"].items()},
        "sem_id": i["sem_id"],
        "total": i["total"],
        "freq": r(i["freq"], 2),
        "ticket_sem": r(i["ticket_sem"], 2),
        "meta_ident": fidelidade.PAR["meta_identificacao"],
        "canais_sem_id": fidelidade.PAR["canais_sem_id"],
        # frequencia de compra em 12 meses dos identificados: [pedidos no ano, clientes]; o simulador recalcula em JS
        "hist": [[int(k), int(v)] for k, v in h.items()],
        "ticket": r(pg["ticket"], 4),
        "margem": fidelidade.MARGEM,
        "a_cada": pg["a_cada"],
        "brindes": fidelidade.PAR["brindes"],
        "uplift": pg["uplift"],
        "base_prog": {k: r(pg[k], 4) for k in ("brindes", "custo_total", "pedidos_a_mais", "resultado", "empate")},
        "politicas": fidelidade.PAR["politicas"],
    }


TELAS = {
    "capa": capa,
    "rfv": rfv_tela,
    "coh": coh,
    "novos": novos,
    "risco": risco_tela,
    "perdas": perdas,
    "camp": camp,
    "prev": prev,
    "desc": desc,
    "oper": oper,
    "mig": mig,
    "metas": metas_tela,
    "cesta": cesta_tela,
    "fid": fid_tela,
}


def gravar(telas=None) -> list[Path]:
    SAIDA.mkdir(parents=True, exist_ok=True)
    base = comum()
    feitos = []
    for chave in telas or TELAS:
        d = base | TELAS[chave]()
        txt = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        for ruim in ("`", "\\", "${", "\n"):
            assert ruim not in txt, f"{chave}: {ruim!r} no JSON"
        p = SAIDA / f"{chave}.json"
        p.write_text(txt, encoding="utf-8")
        feitos.append(p)
    if telas is None:  # painel "Como foi feito" da Home (tools/glossario.py)
        from clientes.tecnicas import TECNICAS

        p = SAIDA / "tecnicas.json"
        p.write_text(json.dumps(TECNICAS, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        feitos.append(p)
    return feitos


if __name__ == "__main__":
    for p in gravar():
        print(p.relative_to(RAIZ), p.stat().st_size, "bytes")
