"""Cohort: safra pelo mes da primeira compra, retencao, situacao do mes, funil de recompra e LTV.

Convencoes:
  - safra = mes da primeira compra do cliente em toda a base; quem comprou no aquecimento (antes de `inicio`) e "antigo"
    e nao forma safra, porque a primeira compra real dele pode ser anterior a base;
  - compra = dia com compra (dois pedidos no mesmo dia contam uma vez no funil);
  - mes M0 = mes da safra; Mk = k meses depois.
"""

import numpy as np
import pandas as pd

MESES_JANELA = {30: 1, 90: 3, 180: 6, 365: 12}  # safra madura: completou a janela antes do mes da posicao


def _mes(s: pd.Series) -> pd.Series:
    return s.dt.to_period("M")


def safras(compras: pd.DataFrame, inicio: pd.Timestamp) -> pd.DataFrame:
    """Uma linha por cliente: primeira compra, safra (mes) e se e antigo (primeira compra no aquecimento)."""
    p = compras.groupby("cliente_id").agg(
        primeira=("data", "min"),
        loja_entrada=("loja_id", "first"),
        canal_entrada=("canal", "first"),
        desconto_entrada=("desconto", "first"),
    )
    p["antigo"] = p["primeira"] < inicio
    p["safra"] = _mes(p["primeira"])
    return p.reset_index()


def atividade(compras: pd.DataFrame, saf: pd.DataFrame) -> pd.DataFrame:
    """Cliente x mes com compra: pedidos, valor e k = meses desde a safra."""
    c = compras.assign(mes=_mes(compras["data"]))
    a = c.groupby(["cliente_id", "mes"]).agg(pedidos=("pedido_id", "size"), valor=("valor", "sum")).reset_index()
    a = a.merge(saf[["cliente_id", "safra", "antigo"]], on="cliente_id")
    a["k"] = (a["mes"] - a["safra"]).apply(lambda x: x.n)
    return a


def matriz(ativ: pd.DataFrame, medida: str = "clientes") -> pd.DataFrame:
    """Safra x meses desde a safra. medida: 'clientes', 'pedidos' ou 'valor' (somente safras, sem antigos)."""
    a = ativ[~ativ["antigo"]]
    if medida == "clientes":
        return a.pivot_table(index="safra", columns="k", values="cliente_id", aggfunc="nunique")
    return a.pivot_table(index="safra", columns="k", values=medida, aggfunc="sum")


def retencao(mat: pd.DataFrame) -> pd.DataFrame:
    """Matriz em % do M0."""
    return mat.div(mat[0], axis=0)


def situacao_mensal(ativ: pd.DataFrame) -> pd.DataFrame:
    """Por mes: novos (safra do mes), recorrentes (compraram no mes anterior tambem), recuperados (voltaram depois de pelo
    menos um mes sem comprar) e perdidos (compraram no mes anterior e nao neste). Clientes e valor."""
    a = ativ[["cliente_id", "mes", "valor", "safra"]]
    meses = pd.period_range(a["mes"].min(), a["mes"].max(), freq="M")
    linhas = []
    for m in meses[1:]:
        agora, antes = a[a["mes"] == m], a[a["mes"] == m - 1]
        novo = agora["safra"] == m
        rec = agora["cliente_id"].isin(antes["cliente_id"])
        perd = ~antes["cliente_id"].isin(agora["cliente_id"])
        linhas.append(
            {
                "mes": m,
                "novos": int(novo.sum()),
                "valor_novos": agora.loc[novo, "valor"].sum(),
                "recorrentes": int((~novo & rec).sum()),
                "valor_recorrentes": agora.loc[~novo & rec, "valor"].sum(),
                "recuperados": int((~novo & ~rec).sum()),
                "valor_recuperados": agora.loc[~novo & ~rec, "valor"].sum(),
                "perdidos": int(perd.sum()),
                "valor_perdidos_mes_anterior": antes.loc[perd, "valor"].sum(),
                "base_mes_anterior": len(antes),
            }
        )
    s = pd.DataFrame(linhas).set_index("mes")
    s["churn_mensal"] = s["perdidos"] / s["base_mes_anterior"]
    return s


def funil(
    compras: pd.DataFrame,
    saf: pd.DataFrame,
    posicao: pd.Timestamp,
    janelas=(30, 90, 180, 365),
    degraus=(1, 2, 3, 5, 10),
) -> pd.DataFrame:
    """% dos clientes da safra com pelo menos N compras (dias com compra) em ate J dias da primeira.
    Entram so as safras que ja completaram a janela: safra ate o mes de (posicao - J dias), excluindo o mes da posicao."""
    s = saf[~saf["antigo"]].set_index("cliente_id")
    dias = (
        compras[["cliente_id", "data"]].drop_duplicates().merge(s[["primeira"]], left_on="cliente_id", right_index=True)
    )
    dias = dias[dias["data"] <= posicao]
    dias["d"] = (dias["data"] - dias["primeira"]).dt.days
    linhas = []
    for j in janelas:
        limite = posicao.to_period("M") - MESES_JANELA.get(j, round(j / 30.4))
        elegiveis = s.index[s["safra"] <= limite]
        n = (
            dias[(dias["d"] <= j) & dias["cliente_id"].isin(elegiveis)]
            .groupby("cliente_id")
            .size()
            .reindex(elegiveis, fill_value=0)
        )
        linhas.append({"janela_dias": j, "clientes": len(elegiveis), **{f"{g}+": (n >= g).mean() for g in degraus}})
    return pd.DataFrame(linhas).set_index("janela_dias")


def ltv(ativ: pd.DataFrame, saf: pd.DataFrame, ate_k: int = 12) -> pd.Series:
    """LTV de receita acumulado por cliente em k meses: soma, mes a mes, do gasto da safra / clientes da safra, usando
    so as safras que ja tem aquele mes."""
    a = ativ[~ativ["antigo"]]
    tam = saf[~saf["antigo"]].groupby("safra").size()
    gasto = a.pivot_table(index="safra", columns="k", values="valor", aggfunc="sum").reindex(columns=range(ate_k + 1))
    ultimo = a["mes"].max()
    por_mes = {}
    for k in range(ate_k + 1):
        ok = [sf for sf in tam.index if sf + k <= ultimo]
        por_mes[k] = (gasto.loc[ok, k].fillna(0).sum() / tam.loc[ok].sum()) if ok else np.nan
    return pd.Series(por_mes, name="ltv").cumsum()
