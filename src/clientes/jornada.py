"""Jornada do cliente novo: funil de positivacao e trajetoria da safra (base do sankey).

Populacao: clientes cuja primeira compra caiu no periodo analisado e que ja tem 12 meses de observacao na posicao
(primeira compra ate posicao - 365 dias). Assim todos tiveram o mesmo tempo para avancar.

Funil: dias com compra no primeiro ano. As etapas seguem a regua do RFV (config/negocio.toml): 2a compra, 3a compra e
os minimos de frequencia das notas 3, 4 e 5 (habito, leal, campeao).

Trajetoria: situacao aos 3, 6 e 12 meses da primeira compra, a partir da porta de entrada (com ou sem cupom):
  ativo com 5 ou mais dias com compra -> "Fiel"; ativo com 2 a 4 -> "Recorrente"; mais de 90 dias sem comprar -> "Inativo".
"""

import itertools

import numpy as np
import pandas as pd

from .rfv import FREQUENCIA_MINIMA, RECENCIA_ATE

OBSERVACAO = 365
MARCOS = [("3 meses", 91), ("6 meses", 182), ("12 meses", 365)]
ESTADOS = ["Fiel", "Recorrente", "Inativo"]


def novos(compras: pd.DataFrame, inicio: pd.Timestamp, posicao: pd.Timestamp) -> pd.DataFrame:
    """Uma linha por cliente novo com 12 meses de observacao: data da 1a compra e se ela teve desconto."""
    prim = compras.groupby("cliente_id").agg(primeira=("data", "min"))
    p1 = compras.merge(prim, left_on=["cliente_id", "data"], right_on=["cliente_id", "primeira"])
    cupom = p1.groupby("cliente_id")["desconto"].sum().gt(0)
    prim["cupom"] = cupom.reindex(prim.index).fillna(False)
    return prim[(prim["primeira"] >= inicio) & (prim["primeira"] <= posicao - pd.Timedelta(days=OBSERVACAO))]


def _dias(compras: pd.DataFrame, nv: pd.DataFrame) -> pd.DataFrame:
    """Dias distintos com compra de cada cliente novo, com a idade (dias desde a 1a compra)."""
    d = compras[compras["cliente_id"].isin(nv.index)][["cliente_id", "data"]].drop_duplicates()
    d = d.join(nv["primeira"], on="cliente_id")
    d["idade"] = (d["data"] - d["primeira"]).dt.days
    return d.sort_values(["cliente_id", "data"])


def etapas() -> list[tuple[str, int]]:
    """Etapas do funil em dias com compra no 1o ano: 1, 2, 3 e os minimos de frequencia das notas 3, 4 e 5."""
    f5, f4, f3 = FREQUENCIA_MINIMA[0], FREQUENCIA_MINIMA[1], FREQUENCIA_MINIMA[2]
    base = [("1ª compra", 1), ("2ª compra", 2), ("3ª compra", 3)]
    return base + [(f"Hábito ({f3}+ dias)", f3), (f"Leal ({f4}+ dias)", f4), (f"Campeão ({f5}+ dias)", f5)]


def funil(compras: pd.DataFrame, inicio: pd.Timestamp, posicao: pd.Timestamp) -> pd.DataFrame:
    """Clientes que chegaram a cada etapa no 1o ano, % do total e da etapa anterior, e mediana de dias ate chegar."""
    nv = novos(compras, inicio, posicao)
    d = _dias(compras, nv)
    d = d[d["idade"] < OBSERVACAO]
    d["ordem"] = d.groupby("cliente_id").cumcount() + 1
    linhas = []
    for nome, k in etapas():
        chegou = d[d["ordem"] == k]
        linhas.append(
            {
                "etapa": nome,
                "dias_com_compra": k,
                "clientes": len(chegou),
                "dias_ate_chegar": float(chegou["idade"].median()) if k > 1 and len(chegou) else 0.0,
            }
        )
    f = pd.DataFrame(linhas)
    f["pct_do_total"] = f["clientes"] / f["clientes"].iloc[0]
    f["pct_da_anterior"] = f["clientes"] / f["clientes"].shift(1)
    f.loc[0, "pct_da_anterior"] = 1.0
    return f


def estado(d: pd.DataFrame, nv: pd.DataFrame, idade: int) -> pd.Series:
    """Situacao de cada cliente novo quando a 1a compra completa `idade` dias."""
    ate = d[d["idade"] <= idade]
    g = ate.groupby("cliente_id").agg(ult=("idade", "max"), n=("idade", "size")).reindex(nv.index)
    ativo = (idade - g["ult"]) <= RECENCIA_ATE[-1]
    return pd.Series(
        np.select([ativo & (g["n"] >= FREQUENCIA_MINIMA[2]), ativo], ["Fiel", "Recorrente"], "Inativo"),
        index=nv.index,
    )


def trajetoria(compras: pd.DataFrame, inicio: pd.Timestamp, posicao: pd.Timestamp) -> pd.DataFrame:
    """Fluxos do sankey: [etapa de origem, estado de origem, etapa de destino, estado de destino, clientes]."""
    nv = novos(compras, inicio, posicao)
    d = _dias(compras, nv)
    col = {"Entrada": np.where(nv["cupom"], "Com cupom", "Sem cupom")}
    for nome, idade in MARCOS:
        col[nome] = estado(d, nv, idade).to_numpy()
    t = pd.DataFrame(col, index=nv.index)
    passos = ["Entrada"] + [m for m, _ in MARCOS]
    fluxos = []
    for a, b in itertools.pairwise(passos):
        g = t.groupby([a, b]).size()
        fluxos += [[a, o, b, de, int(n)] for (o, de), n in g.items()]
    return pd.DataFrame(fluxos, columns=["de_etapa", "de", "para_etapa", "para", "clientes"])
