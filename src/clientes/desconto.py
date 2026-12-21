"""Desconto na primeira compra: o que ele traz e o que ele cobra depois.

Quem entra com cupom e quem entra sem nao sao grupos comparaveis de saida (ticket, loja, dia e epoca diferem). A
comparacao ajustada usa ponderacao pelo inverso da probabilidade de tratamento (IPW): uma regressao logistica estima a
chance de cada cliente ter entrado com desconto dadas as caracteristicas da primeira compra, e cada cliente pesa
1/p (com desconto) ou 1/(1-p) (sem). Com os pesos, os dois grupos ficam parecidos nas covariaveis; a diferenca que
sobra nos resultados e a estimativa do efeito. So controla o que foi medido.
"""

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

FAIXAS = ["sem desconto", "até 10%", "10 a 20%", "20 a 30%", "mais de 30%"]
NUMERICAS = ["bruto_1a"]
CATEGORICAS = ["loja_1a", "turno_1a", "dia_1a", "mes_1a", "trimestre_safra"]
RESULTADOS = ["recomprou", "compras", "receita", "desconto_total", "pct_seguintes_com_desconto"]


def faixa(pct: pd.Series) -> pd.Series:
    p = pct.fillna(0)
    return pd.Categorical(
        np.select([p <= 0, p <= 0.10, p <= 0.20, p <= 0.30], FAIXAS[:4], FAIXAS[4]), categories=FAIXAS, ordered=True
    )


def entrada(compras: pd.DataFrame, saf: pd.DataFrame, posicao: pd.Timestamp, dias: int = 365) -> pd.DataFrame:
    """Uma linha por cliente de safra com `dias` de historia completos: a primeira compra e o que veio em `dias` dias."""
    novos = saf.loc[~saf["antigo"] & (saf["primeira"] <= posicao - pd.Timedelta(days=dias)), ["cliente_id", "primeira"]]
    c = compras.merge(novos, on="cliente_id")
    c = c[c["data"] < c["primeira"] + pd.Timedelta(days=dias)].sort_values(["cliente_id", "data", "pedido_id"])
    p = c.groupby("cliente_id").first()
    e = pd.DataFrame(
        {
            "primeira": p["primeira"],
            "desconto_1a": p["desconto"] > 0,
            "pct_desconto_1a": p["desconto"] / (p["valor"] + p["desconto"]).replace(0, np.nan),
            "ticket_1a": p["valor"],
            "bruto_1a": p["valor"] + p["desconto"],
            "loja_1a": p["loja_id"].astype(str),
            "turno_1a": p["turno"].astype(str),
            "dia_1a": p["data"].dt.dayofweek.astype(str),
            "mes_1a": p["data"].dt.month.astype(str),
            "trimestre_safra": p["data"].dt.to_period("Q").astype(str),
        }
    )
    e["faixa_1a"] = faixa(e["pct_desconto_1a"])
    agg = c.groupby("cliente_id").agg(
        compras=("data", "nunique"), receita=("valor", "sum"), desconto_total=("desconto", "sum")
    )
    seguintes = c[c["data"] > c["primeira"]]
    pct_seg = seguintes.groupby("cliente_id")["desconto"].apply(lambda d: (d > 0).mean())
    e = e.join(agg)
    e["recomprou"] = e["compras"] >= 2
    e["pct_seguintes_com_desconto"] = pct_seg.reindex(e.index)
    return e.reset_index()


def _propensao(e: pd.DataFrame, tratamento: str = "desconto_1a") -> np.ndarray:
    prep = ColumnTransformer(
        [
            ("num", StandardScaler(), NUMERICAS),
            ("cat", OneHotEncoder(handle_unknown="ignore", min_frequency=20), CATEGORICAS),
        ]
    )
    m = make_pipeline(prep, LogisticRegression(max_iter=2000, C=1.0))
    m.fit(e[NUMERICAS + CATEGORICAS], e[tratamento])
    return np.clip(m.predict_proba(e[NUMERICAS + CATEGORICAS])[:, 1], 0.02, 0.98)


def pesos(e: pd.DataFrame, tratamento: str = "desconto_1a") -> pd.Series:
    """Peso IPW de cada cliente (efeito medio na populacao)."""
    ps = _propensao(e, tratamento)
    t = e[tratamento].to_numpy()
    return pd.Series(np.where(t, 1 / ps, 1 / (1 - ps)), index=e.index, name="peso")


def _media(v: pd.Series, w: pd.Series) -> float:
    ok = v.notna()
    return float(np.average(v[ok], weights=w[ok]))


def comparar(e: pd.DataFrame, tratamento: str = "desconto_1a", n_boot: int = 200, seed: int = 0) -> pd.DataFrame:
    """Resultados medios com e sem desconto: brutos e ajustados por IPW, com intervalo de 90% (bootstrap) da diferenca
    ajustada."""
    w = pesos(e, tratamento)
    t = e[tratamento]
    linhas = []
    for r in RESULTADOS:
        sem, com = e.loc[~t, r].mean(), e.loc[t, r].mean()
        sem_aj, com_aj = _media(e.loc[~t, r], w[~t]), _media(e.loc[t, r], w[t])
        linhas.append(
            {
                "resultado": r,
                "sem (bruto)": sem,
                "com (bruto)": com,
                "sem (ajustado)": sem_aj,
                "com (ajustado)": com_aj,
                "diferença ajustada": com_aj - sem_aj,
            }
        )
    tab = pd.DataFrame(linhas).set_index("resultado")

    rng = np.random.default_rng(seed)
    boots = []
    for _ in range(n_boot):
        b = e.iloc[rng.integers(0, len(e), len(e))].reset_index(drop=True)
        wb, tb = pesos(b, tratamento), b[tratamento]
        boots.append([_media(b.loc[tb, r], wb[tb]) - _media(b.loc[~tb, r], wb[~tb]) for r in RESULTADOS])
    boots = np.array(boots)
    tab["ic 5%"], tab["ic 95%"] = np.nanpercentile(boots, 5, axis=0), np.nanpercentile(boots, 95, axis=0)
    return tab


def balanco(e: pd.DataFrame, tratamento: str = "desconto_1a") -> pd.DataFrame:
    """Diferenca padronizada das covariaveis entre os grupos, antes e depois dos pesos (abaixo de 0,1 = equilibrado)."""
    w = pesos(e, tratamento)
    t = e[tratamento]
    x = pd.get_dummies(e[NUMERICAS + CATEGORICAS], columns=CATEGORICAS, dtype=float)
    linhas = []
    for col in x.columns:
        v = x[col]
        dp = np.sqrt((v[t].var() + v[~t].var()) / 2) or 1.0
        antes = (v[t].mean() - v[~t].mean()) / dp
        depois = (_media(v[t], w[t]) - _media(v[~t], w[~t])) / dp
        linhas.append({"covariável": col, "antes": antes, "depois": depois})
    return pd.DataFrame(linhas).set_index("covariável")
