"""Cesta e cross-sell: o que sai junto no mesmo pedido, por segmento e na primeira compra dos novos.

Regras de associacao com mlxtend (fpgrowth + association_rules): suporte = % dos pedidos com o par; confianca = % dos
pedidos com X que levam Y; lift = confianca / % dos pedidos com Y (acima de 1, o par sai junto mais do que o acaso).
Pedidos validos (sem cancelados) dos ultimos 12 meses ate a posicao; a cesta nao precisa de cliente identificado,
o recorte por segmento e o da primeira compra sim.
"""

import pandas as pd
from mlxtend.frequent_patterns import association_rules, fpgrowth

from clientes import silenciar
from clientes.config import CFG

silenciar()  # o mlxtend liga simplefilter('always', DeprecationWarning) ao ser importado

PAR = CFG["cesta"]
PRATOS = PAR["pratos"]  # categorias que puxam o pedido (o anexo e medido sobre elas)


def cestas(pedidos: pd.DataFrame, itens: pd.DataFrame, pos: pd.Timestamp, meses: int = 12) -> pd.DataFrame:
    """Uma linha por pedido valido da janela com item: cliente, valor, produtos e categorias (conjuntos)."""
    d = pd.to_datetime(pedidos["data"])
    p = pedidos[~pedidos["cancelado"] & (d > pos - pd.DateOffset(months=meses)) & (d <= pos)]
    it = itens[itens["pedido_id"].isin(p["pedido_id"])]
    g = it.groupby("pedido_id")
    c = pd.DataFrame({"produtos": g["produto"].agg(frozenset), "categorias": g["categoria"].agg(frozenset)})
    c = c.join(p.set_index("pedido_id")[["cliente_id", "valor", "data"]])
    c["prato"] = c["categorias"].map(lambda s: bool(s & set(PRATOS)))
    c["bebida"] = c["categorias"].map(lambda s: bool(s & set(PAR["bebidas"])))
    c["extra"] = c["categorias"].map(lambda s: bool(s & set(PAR["extras"])))
    return c


def regras(c: pd.DataFrame, nivel: str = "produtos", suporte: float | None = None) -> pd.DataFrame:
    """Pares X -> Y (um item de cada lado) com lift acima de 1, do mais forte para o mais fraco."""
    cols = sorted(set().union(*c[nivel]))
    base = pd.DataFrame([[x in s for x in cols] for s in c[nivel]], columns=cols)
    fi = fpgrowth(base, min_support=suporte or PAR["suporte_min"], use_colnames=True)
    r = association_rules(fi, metric="lift", min_threshold=1.0)
    r = r[(r["antecedents"].map(len) == 1) & (r["consequents"].map(len) == 1)].copy()
    r["x"] = r["antecedents"].map(lambda s: next(iter(s)))
    r["y"] = r["consequents"].map(lambda s: next(iter(s)))
    r["pedidos"] = (r["support"] * len(c)).round().astype(int)
    cols = ["x", "y", "pedidos", "support", "confidence", "lift"]
    return (
        r[cols].rename(columns={"support": "suporte", "confidence": "confianca"}).sort_values("lift", ascending=False)
    )


def anexo(c: pd.DataFrame) -> dict:
    """Pedidos com prato: quantos levam bebida e extra (entrada, porcao, sobremesa), e o ticket com e sem bebida."""
    p = c[c["prato"]]
    return {
        "pedidos_prato": len(p),
        "com_bebida": p["bebida"].mean(),
        "com_extra": p["extra"].mean(),
        "ticket_com_bebida": p.loc[p["bebida"], "valor"].mean(),
        "ticket_sem_bebida": p.loc[~p["bebida"], "valor"].mean(),
    }


def por_segmento(c: pd.DataFrame, tab: pd.DataFrame, ordem: list[str]) -> pd.DataFrame:
    """Por segmento RFV (clientes da tabela rfv na posicao): mix de categorias no valor, anexo de bebida nos pedidos com
    prato, produto mais pedido e a receita a mais se o anexo do segmento chegasse ao melhor segmento (mesmo ticket da bebida).
    """
    seg = tab.set_index("cliente_id")["segmento"]
    x = c[c["cliente_id"].notna()].copy()
    x["segmento"] = x["cliente_id"].astype("int64").map(seg)
    x = x[x["segmento"].notna()]
    extra_bebida = c.loc[c["prato"] & c["bebida"], "valor"].mean() - c.loc[c["prato"] & ~c["bebida"], "valor"].mean()
    linhas = []
    for s in ordem:
        g = x[x["segmento"] == s]
        if g.empty:
            continue
        pr = g[g["prato"]]
        top = pd.Series([p for ps in g["produtos"] for p in ps]).value_counts()
        cats = pd.Series([k for ks in g["categorias"] for k in ks]).value_counts(normalize=False)
        linhas.append(
            {
                "segmento": s,
                "pedidos": len(g),
                "clientes": g["cliente_id"].nunique(),
                "ticket": g["valor"].mean(),
                "itens": g["produtos"].map(len).mean(),
                "anexo_bebida": pr["bebida"].mean() if len(pr) else 0.0,
                "anexo_extra": pr["extra"].mean() if len(pr) else 0.0,
                "top": top.index[0],
                "top2": top.index[1] if len(top) > 1 else "",
                "cats": (cats / len(g)).to_dict(),
                "pedidos_prato": len(pr),
            }
        )
    d = pd.DataFrame(linhas)
    alvo = d.loc[d["pedidos_prato"] >= PAR["pedidos_min"], "anexo_bebida"].max()
    d["receita_a_mais"] = ((alvo - d["anexo_bebida"]).clip(lower=0) * d["pedidos_prato"] * extra_bebida).round(2)
    d.attrs["alvo"], d.attrs["extra_bebida"] = alvo, extra_bebida
    return d


def primeira_compra(
    compras: pd.DataFrame, itens: pd.DataFrame, inicio: pd.Timestamp, pos: pd.Timestamp
) -> pd.DataFrame:
    """Novos com 90 dias de observacao: o que levaram na 1a compra e quantos voltaram em 90 dias, por produto (dos mais
    frequentes) e por presenca de bebida. A taxa por produto e associacao, nao efeito: quem pede X pode ser diferente."""
    prim = compras.groupby("cliente_id").agg(data=("data", "min"), pedido_id=("pedido_id", "first"))
    prim = prim[(prim["data"] >= inicio) & (prim["data"] <= pos - pd.Timedelta(days=90))]
    seg = compras.merge(prim["data"].rename("d0"), left_on="cliente_id", right_index=True)
    volta = seg[(seg["data"] > seg["d0"]) & (seg["data"] <= seg["d0"] + pd.Timedelta(days=90))]["cliente_id"].unique()
    prim["voltou"] = prim.index.isin(volta)
    it = itens[itens["pedido_id"].isin(prim["pedido_id"])]
    por_ped = it.groupby("pedido_id").agg(produtos=("produto", frozenset), categorias=("categoria", frozenset))
    prim = prim.join(por_ped, on="pedido_id").dropna(subset=["produtos"])
    prim["bebida"] = prim["categorias"].map(lambda s: bool(s & set(PAR["bebidas"])))
    ex = prim.explode("produtos")
    t = (
        ex.groupby("produtos")
        .agg(clientes=("voltou", "size"), voltaram=("voltou", "mean"))
        .sort_values("clientes", ascending=False)
    )
    t.attrs["base"] = prim["voltou"].mean()
    t.attrs["n"] = len(prim)
    t.attrs["bebida"] = prim.groupby("bebida")["voltou"].agg(["size", "mean"])
    return t
