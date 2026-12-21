"""CLV probabilistico: quantas compras o cliente ainda vai fazer (MBG/NBD) e quanto gasta em cada uma (Gamma-Gamma).

Unidade de tempo: semana. Uma "compra" e um dia com compra. O MBG/NBD (Batislam et al., 2007) difere do BG/NBD por permitir
que o cliente abandone logo depois da primeira compra; o BG/NBD da probabilidade 1 de "estar vivo" a quem comprou uma vez,
o que nao serve numa base em que a maioria nunca volta.
"""

import numpy as np
import pandas as pd
from pymc_marketing.clv import BetaGeoModel, GammaGammaModel, ModifiedBetaGeoModel, utils

MODELOS = {"BG/NBD": BetaGeoModel, "MBG/NBD": ModifiedBetaGeoModel}


def rfm(compras: pd.DataFrame, ate: pd.Timestamp) -> pd.DataFrame:
    """Resumo por cliente ate a data: frequency (recompras), recency e T (semanas) e monetary_value (gasto medio das recompras)."""
    d = compras[compras["data"] <= ate].groupby(["cliente_id", "data"], as_index=False)["valor"].sum()
    return utils.rfm_summary(d, "cliente_id", "data", "valor", observation_period_end=ate, time_unit="week")


def ajustar(r: pd.DataFrame, modelo: str = "MBG/NBD", seed: int = 0):
    m = MODELOS[modelo]()
    m.fit(r[["customer_id", "frequency", "recency", "T"]], method="map", progressbar=False, random_seed=seed)
    return m


def _v(x) -> np.ndarray:
    return np.asarray(x).squeeze()


def validar(compras: pd.DataFrame, posicao: pd.Timestamp, semanas: int = 26, modelos=("BG/NBD", "MBG/NBD")):
    """Ajusta ate (posicao - semanas) e compara compras previstas x reais no periodo seguinte. Devolve (por decil, totais)."""
    corte = posicao - pd.Timedelta(weeks=semanas)
    r = rfm(compras, corte)
    hold = compras[(compras["data"] > corte) & (compras["data"] <= posicao)].groupby("cliente_id")["data"].nunique()
    r["real"] = r["customer_id"].map(hold).fillna(0)
    decis, tot = [], []
    for nome in modelos:
        m = ajustar(r, nome)
        x = r.assign(
            previsto=_v(m.expected_purchases(r, future_t=semanas)), p_ativo=_v(m.expected_probability_alive(r))
        )
        x["decil"] = pd.qcut(x["previsto"].rank(method="first"), 10, labels=range(1, 11))
        decis.append(x.groupby("decil", observed=True)[["previsto", "real", "p_ativo"]].mean().assign(modelo=nome))
        uma = x[x["frequency"] == 0]
        tot.append(
            {
                "modelo": nome,
                "compras previstas": x["previsto"].sum(),
                "compras reais": x["real"].sum(),
                "erro total": x["previsto"].sum() / x["real"].sum() - 1,
                "P(ativo) médio de quem comprou 1 vez": uma["p_ativo"].mean(),
                "% de quem comprou 1 vez e voltou": (uma["real"] > 0).mean(),
            }
        )
    return pd.concat(decis).reset_index(), pd.DataFrame(tot).set_index("modelo")


def prob_sem_compra(modelo, r: pd.DataFrame, semanas: int) -> np.ndarray:
    """P(nenhuma compra nas proximas `semanas`) = P(ja abandonou) + P(ativo) x P(0 compras | ativo).
    Com o ritmo de compra do cliente ~ Gamma(r + x, alpha + T) a posteriori (processo de Poisson), P(0 | ativo) =
    ((alpha + T) / (alpha + T + t)) ** (r + x). Ignora o abandono dentro da propria janela, o que torna o valor um
    limite inferior (conservador). A biblioteca nao oferece esse metodo para o MBG/NBD."""
    p = modelo.fit_summary()
    pa = _v(modelo.expected_probability_alive(r))
    a_t = p["alpha"] + r["T"].to_numpy()
    zero = (a_t / (a_t + semanas)) ** (p["r"] + r["frequency"].to_numpy())
    return (1 - pa) + pa * zero


def pontuar(compras: pd.DataFrame, posicao: pd.Timestamp, horizonte_semanas: int = 52, janela_risco_semanas: int = 13):
    """Ajusta MBG/NBD e Gamma-Gamma com toda a historia ate a posicao e devolve, por cliente:
    p_ativo, compras previstas no horizonte, prob. de nao comprar na janela de risco, gasto esperado por compra e CLV."""
    r = rfm(compras, posicao)
    mbg = ajustar(r, "MBG/NBD")
    r["p_ativo"] = _v(mbg.expected_probability_alive(r))
    r["compras_prev"] = _v(mbg.expected_purchases(r, future_t=horizonte_semanas))
    r["p_sem_compra"] = prob_sem_compra(mbg, r, janela_risco_semanas)

    rep = r[(r["frequency"] > 0) & (r["monetary_value"] > 0)]
    gg = GammaGammaModel()
    gg.fit(rep[["customer_id", "frequency", "monetary_value"]], method="map", progressbar=False, random_seed=0)
    par = gg.fit_summary()
    media_pop = par["p"] * par["v"] / (par["q"] - 1)  # gasto medio da populacao, usado para quem ainda nao recomprou
    gasto = pd.Series(_v(gg.expected_customer_spend(rep)), index=rep["customer_id"].values)
    r["gasto_esperado"] = r["customer_id"].map(gasto).fillna(media_pop)
    r["clv"] = r["compras_prev"] * r["gasto_esperado"]
    r = r.rename(
        columns={
            "customer_id": "cliente_id",
            "frequency": "recompras",
            "recency": "recencia_sem",
            "T": "idade_sem",
            "monetary_value": "gasto_medio_recompras",
        }
    )
    return r, {
        "mbg": mbg,
        "gg": gg,
        "gasto_medio_populacao": float(media_pop),
        "corr_frequencia_gasto": float(np.corrcoef(rep["frequency"], rep["monetary_value"])[0, 1]),
    }


def grade_p_ativo(modelo, idade_sem: int = 52, freqs=range(0, 21, 2), recencias=range(0, 53, 4)) -> pd.DataFrame:
    """P(ativo) de clientes hipoteticos com a mesma idade: recompras x semana da ultima compra (desde a primeira)."""
    g = pd.DataFrame(
        [(f, r) for f in freqs for r in recencias if (f > 0 and r > 0) or (f == 0 and r == 0)],
        columns=["frequency", "recency"],
    )
    g["T"], g["customer_id"] = idade_sem, range(len(g))
    g["p_ativo"] = _v(modelo.expected_probability_alive(g))
    g["semanas_sem_comprar"] = idade_sem - g["recency"]
    return g
