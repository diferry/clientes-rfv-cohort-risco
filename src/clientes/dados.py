"""Leitura da base em dados/ e recortes usados em todas as analises."""

from pathlib import Path

import pandas as pd

DADOS = Path(__file__).resolve().parents[2] / "dados"
TABELAS = ["lojas", "clientes", "pedidos", "status", "clima", "itens"]
AQUECIMENTO_DIAS = 60  # minimo de historico antes da analise: quem compra nele ja era cliente antes da base


def carregar(pasta: Path = DADOS) -> dict[str, pd.DataFrame]:
    """Le as seis tabelas da base."""
    return {t: pd.read_parquet(pasta / f"{t}.parquet") for t in TABELAS}


def compras(pedidos: pd.DataFrame) -> pd.DataFrame:
    """Pedidos validos de clientes identificados: sem cancelados e com cliente_id. Uma linha por pedido."""
    c = pedidos[pedidos["cliente_id"].notna() & ~pedidos["cancelado"]].copy()
    c["cliente_id"] = c["cliente_id"].astype("int64")
    c["data"] = pd.to_datetime(c["data"]).dt.normalize()
    return c.sort_values(["cliente_id", "data", "pedido_id"]).reset_index(drop=True)


def periodo(pedidos: pd.DataFrame) -> tuple[pd.Timestamp, pd.Timestamp, pd.Timestamp]:
    """(primeiro dia da base, inicio da analise, posicao). A analise usa meses completos: o inicio e o primeiro dia do
    mes seguinte a pelo menos AQUECIMENTO_DIAS de historico; a posicao e o ultimo dia do ultimo mes completo."""
    d = pd.to_datetime(pedidos["data"])
    ini, fim = d.min().normalize(), d.max().normalize()
    inicio = (ini + pd.Timedelta(days=AQUECIMENTO_DIAS) - pd.Timedelta(days=1)).to_period("M").to_timestamp(
        how="end"
    ).normalize() + pd.Timedelta(days=1)
    posicao = fim if fim.is_month_end else (fim.to_period("M") - 1).to_timestamp(how="end").normalize()
    return ini, inicio, posicao
