"""Metas e termometro: indicadores mensais de captacao e retencao, projecao de 3 meses e a meta ideal.

Cada pedido identificado do mes entra num de tres grupos:
  novo        = compra no mes da primeira compra do cliente;
  recorrente  = o cliente tinha comprado nos 90 dias anteriores;
  retorno     = o cliente voltou depois de mais de 90 dias sem comprar (reativado).

Indicadores do mes M:
  captacao    = clientes novos no mes;
  positivacao = % dos novos de M que fizeram a 2a compra em ate 30 dias (so meses com 30 dias de observacao);
  retencao    = % dos clientes que compraram em M-1 e compraram de novo em M;
  recuperacao = clientes que voltaram depois de mais de 90 dias sem comprar.

Projecao (3 meses): receita de cada grupo por ETS (statsmodels, tendencia amortecida), com faixa de 80%, e o custo do
desconto pela taxa de desconto de cada grupo nos ultimos 12 meses.

Meta ideal: o plano de campanha que maximiza a margem esperada em 90 dias com o orcamento do trimestre
(scipy.optimize.linprog), usando a chance natural, o ticket e o valor de uma volta calibrados por segmento
(campanhas.calibrar) e as hipoteses de [campanha]. As voltas a mais do plano viram a meta de recuperacao, retencao e
positivacao; a meta de captacao e o piso de sustentacao (novos por mes para a base ativa nao encolher).
Uma meta preenchida em [metas] no config vence a calculada.
"""

import warnings

import numpy as np
import pandas as pd
from scipy.optimize import linprog

from . import campanhas, rfv
from .config import CFG

JANELA = rfv.RECENCIA_ATE[-1]
POSITIVACAO_DIAS = 30
HIST = 12
GRUPOS = ["novo", "recorrente", "retorno"]
INDICADORES = ["captacao", "positivacao", "retencao", "recuperacao"]
M = CFG.get("metas", {})


def classificar(compras: pd.DataFrame) -> pd.DataFrame:
    """Pedidos com o grupo (novo, recorrente, retorno) e o mes."""
    c = compras[["cliente_id", "data", "valor", "desconto"]].copy()
    c["mes"] = c["data"].dt.to_period("M")
    prim = c.groupby("cliente_id")["data"].transform("min")
    dias = c[["cliente_id", "data"]].drop_duplicates().sort_values(["cliente_id", "data"])
    dias["anterior"] = dias.groupby("cliente_id")["data"].shift(1)
    c = c.merge(dias, on=["cliente_id", "data"], how="left")
    gap = (c["data"] - c["anterior"]).dt.days
    c["grupo"] = np.select([c["mes"] == prim.dt.to_period("M"), gap <= JANELA], ["novo", "recorrente"], "retorno")
    return c


def serie(compras: pd.DataFrame, inicio: pd.Timestamp, posicao: pd.Timestamp) -> pd.DataFrame:
    """Um mes por linha: receita, desconto e clientes de cada grupo e os quatro indicadores."""
    c = classificar(compras)
    meses = pd.period_range(inicio, posicao, freq="M")
    out = pd.DataFrame(index=meses)
    for g in GRUPOS:
        x = c[(c["grupo"] == g)].groupby("mes")
        out[f"receita_{g}"] = x["valor"].sum()
        out[f"desconto_{g}"] = x["desconto"].sum()
        out[f"clientes_{g}"] = x["cliente_id"].nunique()
    out = out.fillna(0)
    out["captacao"] = out["clientes_novo"]
    out["recuperacao"] = c[c["grupo"] == "retorno"].groupby("mes")["cliente_id"].nunique().reindex(meses).fillna(0)

    # positivacao: 2a compra em ate 30 dias da primeira
    d = c[["cliente_id", "data"]].drop_duplicates().sort_values(["cliente_id", "data"])
    d["ordem"] = d.groupby("cliente_id").cumcount()
    p1 = d[d["ordem"] == 0].set_index("cliente_id")["data"]
    p2 = d[d["ordem"] == 1].set_index("cliente_id")["data"].reindex(p1.index)
    pos30 = ((p2 - p1).dt.days <= POSITIVACAO_DIAS).groupby(p1.dt.to_period("M")).mean()
    completo = [m for m in meses if m.end_time.normalize() + pd.Timedelta(days=POSITIVACAO_DIAS) <= posicao]
    out["positivacao"] = pos30.reindex(meses).where(out.index.isin(completo))

    # retencao: quem comprou em M-1 e comprou de novo em M
    quem = c.groupby("mes")["cliente_id"].apply(set).reindex(meses)
    ret = [np.nan] + [
        len(a & b) / len(a) if isinstance(a, set) and isinstance(b, set) and a else np.nan
        for a, b in zip(quem.iloc[:-1], quem.iloc[1:], strict=True)
    ]
    out["retencao"] = ret
    out["compradores"] = quem.map(lambda s: len(s) if isinstance(s, set) else 0)

    # saidas da base ativa: o cliente completa 91 dias sem comprar (e nao voltou antes disso)
    d["proxima"] = d.groupby("cliente_id")["data"].shift(-1)
    saida = d["data"] + pd.Timedelta(days=JANELA + 1)
    sai = d[(d["proxima"].isna() | (d["proxima"] > saida)) & (saida <= posicao)]
    out["saidas"] = (
        (sai["data"] + pd.Timedelta(days=JANELA + 1)).dt.to_period("M").value_counts().reindex(meses).fillna(0)
    )
    return out


def projetar(s: pd.DataFrame, meses: int = 3, nivel: float = 0.8) -> pd.DataFrame:
    """Receita de cada grupo nos proximos meses (ETS com tendencia amortecida) e o custo esperado do desconto."""
    from statsmodels.tsa.exponential_smoothing.ets import ETSModel

    linhas = []
    for g in GRUPOS:
        y = s[f"receita_{g}"].astype(float)
        y.index = y.index.to_timestamp(how="end").normalize()
        y = y.asfreq("ME")
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            fit = ETSModel(y, error="add", trend="add", damped_trend=True).fit(disp=False)
            pr = fit.get_prediction(start=len(y), end=len(y) + meses - 1).summary_frame(alpha=1 - nivel)
        taxa = s[f"desconto_{g}"].iloc[-HIST:].sum() / max(s[f"receita_{g}"].iloc[-HIST:].sum(), 1e-9)
        for i, (data, r) in enumerate(pr.iterrows()):
            media = max(float(r["mean"]), 0.0)
            linhas.append(
                {
                    "grupo": g,
                    "mes": data.to_period("M"),
                    "passo": i + 1,
                    "receita": media,
                    "receita_p10": max(float(r["pi_lower"]), 0.0),
                    "receita_p90": max(float(r["pi_upper"]), 0.0),
                    "taxa_desconto": taxa,
                    "custo_desconto": media * taxa,
                }
            )
    return pd.DataFrame(linhas)


def otimizar(pub: pd.DataFrame, orcamento: float = M.get("orcamento", 1000.0), valor: str = "piso") -> pd.DataFrame:
    """Plano de campanha por segmento que maximiza a margem esperada em 90 dias dentro do orcamento (linprog).

    Variaveis: fracao de cada segmento que recebe cada oferta (so contato, contato + cupom); o resto fica sem acao.
    Maximiza a soma do resultado; respeita o orcamento (contato + cupom) e a soma das fracoes <= 1 por segmento.
    """
    pub = pub.set_index("segmento") if "segmento" in pub.columns else pub
    n = pub["clientes_hoje"].astype(float)
    sims = {o: campanhas.simular(pub, n, k["uplift"], k["desconto"], valor) for o, k in campanhas.OFERTAS.items()}
    ofertas = list(sims)
    segs = list(n.index)
    res = np.array([[sims[o].loc[s, "resultado"] for o in ofertas] for s in segs])  # por segmento inteiro
    custo = np.array([[sims[o].loc[s, "custo_contato"] + sims[o].loc[s, "custo_cupom"] for o in ofertas] for s in segs])
    k = len(segs) * len(ofertas)
    soma = np.zeros((len(segs), k))
    for i in range(len(segs)):
        soma[i, i * len(ofertas) : (i + 1) * len(ofertas)] = 1
    sol = linprog(
        -res.ravel(),
        A_ub=np.vstack([custo.ravel(), soma]),
        b_ub=np.concatenate([[orcamento], np.ones(len(segs))]),
        bounds=[(0, 1)] * k,
        method="highs",
    )
    x = sol.x.reshape(len(segs), len(ofertas)) if sol.success else np.zeros((len(segs), len(ofertas)))
    linhas = []
    for i, s in enumerate(segs):
        f = x[i]
        frac = float(f.sum())
        escolha = ofertas[int(np.argmax(f))] if frac > 1e-6 else "sem ação"
        linhas.append(
            {
                "segmento": s,
                "tipo": campanhas.TIPO.get(s, ""),
                "acao": escolha,
                "clientes": float(n[s]),
                "clientes_alvo": float(n[s] * frac),
                "custo": float((f * custo[i]).sum()),
                "voltas_a_mais": float(sum(f[j] * sims[o].loc[s, "voltas_a_mais"] for j, o in enumerate(ofertas))),
                "margem_a_mais": float(sum(f[j] * sims[o].loc[s, "margem_a_mais"] for j, o in enumerate(ofertas))),
                "resultado": float((f * res[i]).sum()),
            }
        )
    return pd.DataFrame(linhas)


def metas(s: pd.DataFrame, plano: pd.DataFrame) -> pd.DataFrame:
    """Base (mediana de 12 meses), melhor mes, meta ideal (do plano) e meta usada, por indicador."""
    h = s.iloc[-HIST:]
    base = {i: float(h[i].dropna().median()) for i in INDICADORES}
    melhor = {i: float(h[i].dropna().max()) for i in INDICADORES}
    extra = plano.set_index("segmento")["voltas_a_mais"]
    fora = extra[extra.index.isin(rfv.FORA_DA_BASE)].sum() / 3
    ativos = extra[extra.index.isin(rfv.ATIVOS) & ~extra.index.isin(["Novos clientes", "Promissores"])].sum() / 3
    nv = plano.set_index("segmento").loc[["Novos clientes", "Promissores"]]
    up_novos = nv["voltas_a_mais"].sum() / max(nv["clientes"].sum(), 1)
    piso = float(h["saidas"].median() - h["recuperacao"].median() - fora)
    ideal = {
        "captacao": max(piso, 0.0),
        "positivacao": base["positivacao"] + up_novos,
        "retencao": base["retencao"] + ativos / max(float(h["compradores"].median()), 1),
        "recuperacao": base["recuperacao"] + fora,
    }
    linhas = []
    for i in INDICADORES:
        conf = float(M.get(i, 0) or 0)
        meta = conf if conf > 0 else ideal[i]
        ult = h[i].dropna()
        linhas.append(
            {
                "indicador": i,
                "base": base[i],
                "melhor": melhor[i],
                "ideal": ideal[i],
                "meta": meta,
                "origem": "config" if conf > 0 else "plano ótimo" if i != "captacao" else "piso de sustentação",
                "atual": float(ult.iloc[-1]) if len(ult) else np.nan,
                "mes_atual": str(ult.index[-1]) if len(ult) else "",
            }
        )
    out = pd.DataFrame(linhas)
    out["atingimento"] = out["atual"] / out["meta"]
    return out


def backtest(s: pd.DataFrame, minimo: int = 12, meses: int = 3) -> pd.DataFrame:
    """Erro da projecao feita no passado: para cada origem com `minimo` meses de historia, projeta `meses` a frente e
    compara com o realizado. Referencia ingenua: a media dos 3 ultimos meses. Erro absoluto medio em % do realizado."""
    linhas = []
    for fim in range(minimo, len(s) - meses + 1):
        passado, futuro = s.iloc[:fim], s.iloc[fim : fim + meses]
        pr = projetar(passado, meses)
        for g in GRUPOS:
            real = futuro[f"receita_{g}"].to_numpy()
            prev = pr[pr["grupo"] == g]["receita"].to_numpy()
            ing = passado[f"receita_{g}"].iloc[-3:].mean()
            for k in range(meses):
                linhas.append(
                    {
                        "origem": str(passado.index[-1]),
                        "grupo": g,
                        "passo": k + 1,
                        "erro_ets": abs(prev[k] - real[k]) / real[k],
                        "erro_ingenuo": abs(ing - real[k]) / real[k],
                    }
                )
    return pd.DataFrame(linhas)
