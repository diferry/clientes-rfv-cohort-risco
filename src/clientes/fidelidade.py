"""Fidelidade e engajamento: quanto vale identificar o cliente e quanto custa um programa de brinde progressivo.

A base so conhece quem se identifica no pedido; o RFV, o cohort e as campanhas valem para esse publico. A primeira parte
mede onde a identificacao falta (por tipo de pedido) e quanto cada ponto percentual a mais traria de clientes
contataveis. A segunda simula o cartao fidelidade (a cada N pedidos, um brinde) sobre a frequencia real dos identificados:
custo do brinde, inclusive para quem viria de qualquer jeito, e o uplift de frequencia que empata o programa.
"""

import numpy as np
import pandas as pd

from clientes.config import CFG

PAR = CFG["fidelidade"]
MARGEM = CFG["campanha"]["margem"]


def _janela(pedidos: pd.DataFrame, pos: pd.Timestamp, meses: int = 12) -> pd.DataFrame:
    d = pd.to_datetime(pedidos["data"])
    return pedidos[~pedidos["cancelado"] & (d > pos - pd.DateOffset(months=meses)) & (d <= pos)]


def identificacao(pedidos: pd.DataFrame, pos: pd.Timestamp) -> dict:
    """Pedidos dos ultimos 12 meses por tipo: volume, % identificado, ticket; e o valor de cada p.p. de identificacao a
    mais nos tipos sem identificacao (pedidos/ano, clientes novos na base contatavel, receita que passa a ter dono)."""
    p = _janela(pedidos, pos)
    tipos = (
        p.groupby("tipo")
        .agg(pedidos=("valor", "size"), ident=("cliente_id", lambda s: s.notna().mean()), ticket=("valor", "mean"))
        .sort_values("pedidos", ascending=False)
    )
    ident = p[p["cliente_id"].notna()]
    freq = len(ident) / ident["cliente_id"].nunique()
    sem = p[p["tipo"].isin(PAR["canais_sem_id"])]
    por_pp = {"pedidos": len(sem) * 0.01, "clientes": len(sem) * 0.01 / freq, "receita": sem["valor"].sum() * 0.01}
    meses = (
        p.assign(m=pd.to_datetime(p["data"]).dt.to_period("M"))
        .groupby("m")["cliente_id"]
        .apply(lambda s: s.notna().mean())
    )
    return {
        "tipos": tipos,
        "freq": freq,
        "por_pp": por_pp,
        "sem_id": len(sem),
        "total": len(p),
        "ident": p["cliente_id"].notna().mean(),
        "meses": meses,
        "ticket_sem": sem["valor"].mean(),
    }


def programa(
    compras: pd.DataFrame,
    pos: pd.Timestamp,
    a_cada: int | None = None,
    custo: float | None = None,
    uplift: float | None = None,
) -> dict:
    """Cartao fidelidade sobre os identificados com compra nos ultimos 12 meses. Brindes pagos = soma de
    floor(pedidos / N) por cliente (com o uplift, sobre a frequencia aumentada). Resultado = margem dos pedidos a mais -
    custo de todos os brindes. Empate = menor uplift com resultado >= 0."""
    n = a_cada or PAR["a_cada"]
    cu = custo if custo is not None else PAR["brindes"][1][1]
    up = PAR["uplift"] if uplift is None else uplift
    c = compras[(compras["data"] > pos - pd.DateOffset(months=12)) & (compras["data"] <= pos)]
    f = c.groupby("cliente_id").size()
    ticket = c["valor"].mean()

    def conta(u):
        fu = f * (1 + u)
        brindes = np.floor(fu / n).sum()
        extra = (fu - f).sum()
        return brindes, extra, extra * ticket * MARGEM - brindes * cu

    brindes, extra, res = conta(up)
    emp = next((u / 1000 for u in range(1001) if conta(u / 1000)[2] >= 0), None)
    return {
        "clientes": len(f),
        "pedidos": int(f.sum()),
        "ticket": ticket,
        "a_cada": n,
        "custo": cu,
        "uplift": up,
        "com_brinde": int((f >= n).sum()),
        "brindes": brindes,
        "pedidos_a_mais": extra,
        "resultado": res,
        "custo_total": brindes * cu,
        "empate": emp,
        "hist": f.value_counts().sort_index(),
    }
