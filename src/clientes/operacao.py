"""A operacao (tempo de entrega e cancelamento) muda a volta do cliente?

Comparar pedidos lentos com pedidos rapidos de clientes diferentes mistura o efeito da entrega com o perfil do cliente
(quem pede muito tem mais pedidos lentos e tambem volta mais). Aqui a comparacao e **dentro do mesmo cliente**: para
cada pedido, a volta em ate `janela` dias menos a taxa media de volta daquele cliente. A media desse desvio por grupo
(lento x normal, cancelado x valido) e o efeito com o cliente controlado (efeito fixo por cliente). O intervalo vem de
bootstrap por cliente.
"""

import numpy as np
import pandas as pd

JANELA = 60
FAIXAS_MIN = [0, 30, 45, 60, 75, 90, 120, 180]


def eventos(pedidos: pd.DataFrame, status: pd.DataFrame, posicao: pd.Timestamp, janela: int = JANELA) -> pd.DataFrame:
    """Uma linha por pedido de cliente identificado (valido ou cancelado) com `janela` dias de observacao depois dele.

    gap = dias ate a proxima compra valida. Para pedido valido, a proxima compra e de outro dia; para cancelado, vale
    um pedido refeito no mesmo dia (recuperacao imediata)."""
    p = pedidos[pedidos["cliente_id"].notna() & (pedidos["data"] <= posicao)].copy()
    p["cliente_id"] = p["cliente_id"].astype("int64")
    p = p.sort_values(["data", "hora", "pedido_id"]).reset_index(drop=True)
    p["seq"] = np.arange(len(p))
    validos = p.loc[~p["cancelado"], ["cliente_id", "data", "seq"]]

    dia = validos[["cliente_id", "data"]].drop_duplicates().rename(columns={"data": "prox"}).sort_values("prox")
    a = pd.merge_asof(  # primeira compra valida em data posterior
        p[~p["cancelado"]].sort_values("data"),
        dia,
        left_on="data",
        right_on="prox",
        by="cliente_id",
        direction="forward",
        allow_exact_matches=False,
    )
    seq = validos.rename(columns={"data": "prox", "seq": "seq_prox"}).sort_values("seq_prox")
    b = pd.merge_asof(
        p[p["cancelado"]].sort_values("seq"),
        seq,
        left_on="seq",
        right_on="seq_prox",
        by="cliente_id",
        direction="forward",
        allow_exact_matches=False,
    )
    ev = pd.concat([a, b.drop(columns="seq_prox")], ignore_index=True)
    ev["gap"] = (ev["prox"] - ev["data"]).dt.days
    ev["volta"] = ev["gap"] <= janela
    ev = ev[ev["data"] <= posicao - pd.Timedelta(days=janela)]

    ev = ev.merge(status[["pedido_id", "situacao", "seg_total", "gargalo", "faixa_sla"]], on="pedido_id", how="left")
    minutos = ev["seg_total"] / 60
    ok = ~ev["cancelado"] & (ev["situacao"] == "Entregue") & minutos.between(5, 180)
    ev["minutos"] = minutos.where(ok)
    ev["faixa_min"] = pd.cut(ev["minutos"], FAIXAS_MIN)
    ev["lento"] = (ev["minutos"] > 75).where(ev["minutos"].notna())
    ev = ev.sort_values(["cliente_id", "seq"])
    ev["n_compra"] = ev.groupby("cliente_id")["cancelado"].transform(lambda s: (~s).cumsum())
    return ev.drop(columns="seq").reset_index(drop=True)


def _pesos_bootstrap(n_clientes: int, n_boot: int, seed: int) -> np.ndarray:
    """Quantas vezes cada cliente entra em cada reamostragem (bootstrap por cliente sem montar as amostras)."""
    rng = np.random.default_rng(seed)
    return rng.multinomial(n_clientes, np.full(n_clientes, 1 / n_clientes), size=n_boot).astype(float)


def efeito_dentro(ev: pd.DataFrame, grupo: str, n_boot: int = 500, seed: int = 0) -> pd.DataFrame:
    """Desvio medio da volta em relacao a media do proprio cliente, por categoria de `grupo` (so clientes com mais de
    uma categoria), em pontos percentuais. Com intervalo de 90% por bootstrap de clientes."""
    d = ev[ev[grupo].notna()][["cliente_id", grupo, "volta"]].copy()
    d["volta"] = d["volta"].astype(float)
    d = d[d.groupby("cliente_id")[grupo].transform("nunique") > 1]
    d["desvio"] = d["volta"] - d.groupby("cliente_id")["volta"].transform("mean")
    soma = d.pivot_table(index="cliente_id", columns=grupo, values="desvio", aggfunc="sum", fill_value=0, observed=True)
    cont = d.pivot_table(
        index="cliente_id", columns=grupo, values="desvio", aggfunc="size", fill_value=0, observed=True
    )
    w = _pesos_bootstrap(len(soma), n_boot, seed)
    boots = (w @ soma.to_numpy()) / (w @ cont.to_numpy())
    out = pd.DataFrame(
        {
            "pedidos": cont.sum(),
            "efeito (p.p.)": soma.sum() / cont.sum() * 100,
            "ic 5%": np.percentile(boots, 5, axis=0) * 100,
            "ic 95%": np.percentile(boots, 95, axis=0) * 100,
        }
    )
    out.attrs["clientes"] = len(soma)
    return out


def habito(ev: pd.DataFrame, ate: int = 8) -> pd.DataFrame:
    """Probabilidade de voltar em `janela` dias depois da n-esima compra valida."""
    v = ev[~ev["cancelado"]]
    return (
        v.groupby(v["n_compra"].clip(upper=ate))["volta"]
        .agg(["mean", "size"])
        .rename(columns={"mean": "volta", "size": "pedidos"})
    )


def efeito_fixo(ev: pd.DataFrame, tratamento: str, n_boot: int = 500, seed: int = 0) -> dict:
    """Efeito de um tratamento binario na volta com efeito fixo por cliente (regressao linear dentro do cliente):
    quanto a chance de voltar muda, em pontos percentuais, quando o mesmo cliente passa pelo tratamento. Comparado com
    a diferenca bruta entre pedidos com e sem o tratamento."""
    d = ev[ev[tratamento].notna()][["cliente_id", tratamento, "volta"]].copy()
    d["x"], d["y"] = d[tratamento].astype(float), d["volta"].astype(float)
    bruto = d.loc[d["x"] == 1, "y"].mean() - d.loc[d["x"] == 0, "y"].mean()
    # estatisticas suficientes por cliente: o estimador dentro do cliente e (sum Sxy) / (sum Sxx)
    g = d.assign(xy=d["x"] * d["y"], xx=d["x"] ** 2).groupby("cliente_id")[["x", "y", "xy", "xx"]].sum()
    n = d.groupby("cliente_id").size()
    sxy = (g["xy"] - g["x"] * g["y"] / n).to_numpy()
    sxx = (g["xx"] - g["x"] ** 2 / n).to_numpy()
    w = _pesos_bootstrap(len(g), n_boot, seed)
    boots = (w @ sxy) / (w @ sxx)
    return {
        "diferença bruta (p.p.)": float(bruto * 100),
        "efeito dentro do cliente (p.p.)": float(sxy.sum() / sxx.sum() * 100),
        "ic 5%": float(np.percentile(boots, 5) * 100),
        "ic 95%": float(np.percentile(boots, 95) * 100),
        "pedidos com o tratamento": int((d["x"] == 1).sum()),
        "clientes com variação": int((sxx > 0).sum()),
    }
