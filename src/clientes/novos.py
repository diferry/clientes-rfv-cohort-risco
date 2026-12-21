"""Novos clientes: positivacao (segunda compra), janela de ativacao e permanencia.

Positivacao: segunda compra (em outro dia) ate `JANELA` dias depois da primeira. So clientes de safra (os antigos, do
aquecimento da base, ficam fora). A nota de positivacao usa so o que se sabe no dia da primeira compra, para poder agir
logo depois dela; a validacao e no tempo (treina nas safras antigas, testa nas recentes).

Permanencia: dias da primeira compra ate o abandono (90 dias sem comprar), com censura (sobrevivencia.vida). O tempo
medio de vida no primeiro ano e a area sob a curva de Kaplan-Meier ate 365 dias (RMST).
"""

import numpy as np
import pandas as pd
from lifelines import KaplanMeierFitter
from lifelines.utils import restricted_mean_survival_time
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from . import desconto, sobrevivencia

JANELA = 90
CATEGORICAS = ["entrega_1a", "faixa_desconto_1a", "loja_1a", "turno_1a", "dia_1a", "clima_1a"]
NUMERICAS = ["ticket_log"]
DIAS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]


def base(
    compras: pd.DataFrame, saf: pd.DataFrame, status: pd.DataFrame, clima: pd.DataFrame, posicao: pd.Timestamp
) -> pd.DataFrame:
    """Uma linha por cliente de safra: a primeira compra, a segunda (se houve) e se positivou em `JANELA` dias.

    `maduro` = a primeira compra tem pelo menos `JANELA` dias na posicao (o rotulo esta fechado).
    """
    pe = sobrevivencia.primeira_experiencia(compras[compras["data"] <= posicao], status, clima)
    s2 = sobrevivencia.ate_segunda_compra(compras, saf, posicao)
    b = s2.merge(pe, on="cliente_id", how="left").merge(saf[["cliente_id", "safra"]], on="cliente_id", how="left")
    b["dias_desde_1a"] = (posicao - b["primeira"]).dt.days
    b["dias_ate_2a"] = b["duracao"].where(b["evento"] == 1)
    b["maduro"] = b["dias_desde_1a"] >= JANELA
    b["positivou"] = (b["evento"] == 1) & (b["dias_ate_2a"] <= JANELA)
    b["faixa_desconto_1a"] = desconto.faixa(b["pct_desconto_1a"].fillna(0)).astype(str)
    b["dia_1a"] = pd.Categorical(b["primeira"].dt.dayofweek.map(dict(enumerate(DIAS))), categories=DIAS)
    b["clima_1a"] = np.select(
        [~b["clima_registrado_1a"].fillna(False).astype(bool), b["chuva_1a"].fillna(False).astype(bool)],
        ["sem registro", "chuva"],
        "sem chuva",
    )
    b["ticket_log"] = np.log1p(b["ticket_1a"])
    b["status"] = np.select([b["positivou"], b["maduro"]], ["positivou", "não positivou"], "na janela")
    return b.drop(columns=["evento", "duracao"])


def modelo() -> object:
    prep = ColumnTransformer(
        [
            ("cat", OneHotEncoder(handle_unknown="ignore", drop="first"), CATEGORICAS),
            ("num", StandardScaler(), NUMERICAS),
        ]
    )
    return make_pipeline(prep, LogisticRegression(C=0.5, max_iter=2000))


def _x(b: pd.DataFrame) -> pd.DataFrame:
    x = b[CATEGORICAS + NUMERICAS].copy()
    for c in CATEGORICAS:
        x[c] = x[c].astype(str)
    return x


def validar(b: pd.DataFrame, corte: pd.Timestamp) -> dict:
    """Treina nas safras ate `corte` e testa nas seguintes (so rotulos fechados)."""
    m = b[b["maduro"]]
    tr, te = m[m["primeira"] < corte], m[m["primeira"] >= corte]
    mod = modelo().fit(_x(tr), tr["positivou"])
    p = mod.predict_proba(_x(te))[:, 1]
    q = pd.qcut(pd.Series(p).rank(method="first"), 5, labels=False)
    por_quintil = pd.Series(te["positivou"].to_numpy()).groupby(q.to_numpy()).mean()
    return {
        "treino": len(tr),
        "teste": len(te),
        "auc": roc_auc_score(te["positivou"], p),
        "taxa_base": te["positivou"].mean(),
        "taxa_por_quintil": por_quintil,
    }


def treinar(b: pd.DataFrame):
    m = b[b["maduro"]]
    return modelo().fit(_x(m), m["positivou"])


def efeitos(mod) -> pd.DataFrame:
    """Razao de chances de cada categoria contra a de referencia (a primeira de cada atributo)."""
    prep, lr = mod[0], mod[-1]
    nomes = prep.get_feature_names_out()
    r = pd.DataFrame({"termo": nomes, "coef": lr.coef_[0]})
    r["atributo"] = r["termo"].str.split("__").str[1].str.rsplit("_", n=1).str[0]
    r.loc[r["termo"].str.startswith("num__"), "atributo"] = "ticket (log, padronizado)"
    r["nivel"] = r["termo"].str.rsplit("_", n=1).str[1]
    r["razao_de_chances"] = np.exp(r["coef"])
    return r[["atributo", "nivel", "razao_de_chances"]]


def pontuar(mod, b: pd.DataFrame) -> pd.Series:
    """Probabilidade de positivar em `JANELA` dias, dado so o que se sabe na primeira compra."""
    return pd.Series(mod.predict_proba(_x(b))[:, 1], index=b.index, name="p_positivacao")


def janela_ativacao(b: pd.DataFrame, ate: int = 180) -> pd.DataFrame:
    """Entre quem fez a segunda compra (safras maduras de `ate` dias): % acumulado por dias desde a primeira."""
    m = b[(b["dias_desde_1a"] >= ate) & b["dias_ate_2a"].notna() & (b["dias_ate_2a"] <= ate)]
    d = np.arange(1, ate + 1)
    acum = np.searchsorted(np.sort(m["dias_ate_2a"].to_numpy()), d, side="right") / len(m)
    base_total = (b["dias_desde_1a"] >= ate).sum()
    return pd.DataFrame({"dias": d, "pct_das_segundas": acum, "pct_dos_novos": acum * len(m) / base_total}).set_index(
        "dias"
    )


def permanencia(
    compras: pd.DataFrame, saf: pd.DataFrame, posicao: pd.Timestamp, grupos: dict[str, pd.Series], ate: int = 365
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Curvas de Kaplan-Meier (semanais) e resumo (clientes, mediana, dias medios de vida no 1o ano) por grupo.

    `grupos`: nome do recorte -> Series cliente_id -> rotulo do grupo.
    """
    v = sobrevivencia.vida(compras, saf, posicao).set_index("cliente_id")
    tempos = np.arange(0, ate + 1, 7)
    curvas, resumo = [], []
    for recorte, g in grupos.items():
        vv = v.join(g.rename("grupo"), how="inner").dropna(subset=["grupo"])
        for nome, x in vv.groupby("grupo", observed=True):
            if len(x) < 50:
                continue
            km = KaplanMeierFitter().fit(x["duracao"], x["evento"])
            s = km.survival_function_at_times(tempos).to_numpy()
            curvas.append(pd.DataFrame({"recorte": recorte, "grupo": nome, "dias": tempos, "sobrevivencia": s}))
            resumo.append(
                {
                    "recorte": recorte,
                    "grupo": nome,
                    "clientes": len(x),
                    "dias_de_vida_1o_ano": restricted_mean_survival_time(km, t=ate),
                    "ativos_em_6_meses": float(km.survival_function_at_times(182).iloc[0]),
                    "ativos_em_1_ano": float(km.survival_function_at_times(ate).iloc[0]),
                }
            )
    return pd.concat(curvas, ignore_index=True), pd.DataFrame(resumo)


def valor_da_positivacao(compras: pd.DataFrame, b: pd.DataFrame, dias: int = 365) -> pd.DataFrame:
    """Receita em `dias` desde a primeira compra, de quem positivou e de quem nao (safras com `dias` de historia)."""
    m = b[b["dias_desde_1a"] >= dias][["cliente_id", "primeira", "positivou"]]
    c = compras.merge(m, on="cliente_id")
    c = c[(c["data"] >= c["primeira"]) & (c["data"] < c["primeira"] + pd.Timedelta(days=dias))]
    rec = c.groupby("cliente_id").agg(receita=("valor", "sum"), dias_com_compra=("data", "nunique"))
    m = m.set_index("cliente_id").join(rec)
    return m.groupby("positivou").agg(
        clientes=("receita", "size"), receita_1o_ano=("receita", "mean"), dias_com_compra=("dias_com_compra", "mean")
    )


def chance_pelo_silencio(b: pd.DataFrame, ate: int = JANELA) -> pd.DataFrame:
    """P(positivar em `JANELA` dias | ainda nao voltou depois de d dias), nas safras com rotulo fechado.

    E a nota de positivacao que funciona: a primeira compra nao separa quem volta (ver `validar`), o silencio sim.
    """
    m = b[b["maduro"]]
    d2 = m["dias_ate_2a"].to_numpy()
    pos = m["positivou"].to_numpy()
    linhas = []
    for d in range(ate + 1):
        resta = ~(d2 <= d)  # ainda nao voltou ate d (NaN = nunca voltou)
        linhas.append({"dias_sem_voltar": d, "chance": pos[resta].mean(), "clientes": int(resta.sum())})
    return pd.DataFrame(linhas).set_index("dias_sem_voltar")


def pontuar_na_janela(b: pd.DataFrame, curva: pd.DataFrame) -> pd.Series:
    """Chance de positivar de cada cliente ainda na janela, pelo tempo de silencio desde a primeira compra."""
    na = b["status"] == "na janela"
    return b.loc[na, "dias_desde_1a"].clip(upper=curva.index.max()).map(curva["chance"]).rename("chance_positivar")
