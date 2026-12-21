"""Tempo ate o abandono e a primeira experiencia do cliente.

Abandono: 90 dias sem comprar (o mesmo corte que leva o cliente a "Inativos" no RFV). O cliente e dado como perdido no dia
em que completa 90 dias sem compra; a duracao vai da primeira compra ate esse dia. Quem ainda nao completou 90 dias
sem compra na data de posicao e censurado (duracao = posicao - primeira compra).
"""

import numpy as np
import pandas as pd

INATIVO_DIAS = 90


def vida(compras: pd.DataFrame, saf: pd.DataFrame, posicao: pd.Timestamp, inativo: int = INATIVO_DIAS) -> pd.DataFrame:
    """Uma linha por cliente de safra: duracao (dias), evento (1 = abandonou, 0 = censurado) e compras ate o abandono."""
    novos = saf.loc[~saf["antigo"], "cliente_id"]
    dias = (
        compras[compras["cliente_id"].isin(novos) & (compras["data"] <= posicao)][["cliente_id", "data"]]
        .drop_duplicates()
        .sort_values(["cliente_id", "data"])
    )
    dias["prox"] = dias.groupby("cliente_id")["data"].shift(-1)
    dias["gap"] = (dias["prox"].fillna(posicao) - dias["data"]).dt.days
    dias["fim_vida"] = dias["gap"] > inativo
    dias.loc[dias["prox"].isna(), "fim_vida"] = (posicao - dias["data"]).dt.days >= inativo
    dias["ordem"] = dias.groupby("cliente_id").cumcount() + 1
    prim = dias.groupby("cliente_id")["data"].min()
    corte = dias[dias["fim_vida"]].groupby("cliente_id").first()
    v = pd.DataFrame({"primeira": prim})
    v["evento"] = v.index.isin(corte.index).astype(int)
    perdido_em = corte["data"] + pd.Timedelta(days=inativo)
    v["duracao"] = np.where(
        v["evento"] == 1, (perdido_em.reindex(v.index) - v["primeira"]).dt.days, (posicao - v["primeira"]).dt.days
    )
    v["compras_na_vida"] = corte["ordem"].reindex(v.index).fillna(dias.groupby("cliente_id").size()).astype(int)
    return v.reset_index()


def ate_segunda_compra(compras: pd.DataFrame, saf: pd.DataFrame, posicao: pd.Timestamp) -> pd.DataFrame:
    """Dias da primeira ate a segunda compra (dia diferente). evento = 1 se recomprou ate a posicao; senao, censurado."""
    novos = saf.loc[~saf["antigo"], ["cliente_id", "primeira"]]
    d = compras[compras["data"] <= posicao][["cliente_id", "data"]].drop_duplicates()
    d = d.merge(novos, on="cliente_id")
    seg = d[d["data"] > d["primeira"]].groupby("cliente_id")["data"].min()
    v = novos.set_index("cliente_id")
    v["evento"] = v.index.isin(seg.index).astype(int)
    v["duracao"] = np.where(
        v["evento"] == 1, (seg.reindex(v.index) - v["primeira"]).dt.days, (posicao - v["primeira"]).dt.days
    )
    return v.reset_index()


def primeira_experiencia(compras: pd.DataFrame, status: pd.DataFrame, clima: pd.DataFrame) -> pd.DataFrame:
    """O que aconteceu na primeira compra: desconto, ticket, tempo de entrega, dia, turno e clima."""
    p = compras.sort_values(["cliente_id", "data", "pedido_id"]).groupby("cliente_id").first().reset_index()
    p = p.merge(status[["pedido_id", "seg_total", "faixa_sla"]], on="pedido_id", how="left")
    p = p.merge(clima[["data", "condicao", "sensacao"]], on="data", how="left")
    minutos = p["seg_total"] / 60
    p["entrega_1a"] = pd.Categorical(
        np.select(
            [minutos.isna() | (minutos > 180), minutos <= 45, minutos <= 60],
            ["sem registro", "até 45 min", "45 a 60 min"],
            "mais de 60 min",
        ),
        categories=["até 45 min", "45 a 60 min", "mais de 60 min", "sem registro"],
    )
    p["desconto_1a"] = p["desconto"] > 0
    p["pct_desconto_1a"] = p["desconto"] / (p["valor"] + p["desconto"]).replace(0, np.nan)
    p["fim_de_semana_1a"] = p["data"].dt.dayofweek >= 4  # sexta a domingo
    p["chuva_1a"] = p["condicao"].isin(["Chuvoso", "Garoa"])
    p["clima_registrado_1a"] = p["condicao"].notna() & (p["condicao"] != "Sem registro")
    return p.rename(columns={"valor": "ticket_1a", "loja_id": "loja_1a", "turno": "turno_1a"})[
        [
            "cliente_id",
            "ticket_1a",
            "desconto_1a",
            "pct_desconto_1a",
            "entrega_1a",
            "faixa_sla",
            "loja_1a",
            "turno_1a",
            "fim_de_semana_1a",
            "chuva_1a",
            "clima_registrado_1a",
        ]
    ]
