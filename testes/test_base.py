"""Conferencias da base publicada em dados/.

A base vem de uma operacao real de food service, mascarada antes de chegar aqui (ver README). Estes testes garantem que a
mascara chegou inteira: colunas permitidas, clientes com nome ficticio, CPF propositalmente invalido e chaves consistentes.
"""

import re
from pathlib import Path

import pandas as pd
import pytest

DADOS = Path(__file__).resolve().parents[1] / "dados"
COLUNAS = {
    "lojas": ["loja_id", "loja", "inicio_vendas"],
    "clientes": ["cliente_id", "nome", "cpf"],
    "pedidos": [
        "pedido_id",
        "data",
        "hora",
        "turno",
        "loja_id",
        "tipo",
        "canal",
        "cliente_id",
        "cancelado",
        "valor",
        "desconto",
        "acrescimo",
        "taxa_entrega",
    ],
    "status": ["pedido_id", "situacao", "modalidade", "seg_espera", "seg_entrega", "seg_total", "faixa_sla", "gargalo"],
    "clima": ["data", "condicao", "sensacao"],
}
PRIMEIROS = r"Fulano|Beltrano|Cicrano|Sicrano|Mengano|Fulana|Beltrana|Cicrana|Sicrana|Mengana"

pytestmark = pytest.mark.skipif(not (DADOS / "pedidos.parquet").exists(), reason="base ainda nao copiada para dados/")


@pytest.fixture(scope="module")
def t():
    return {n: pd.read_parquet(DADOS / f"{n}.parquet") for n in COLUNAS}


def dv_cpf(base9):
    d = [int(c) for c in base9]
    d1 = (sum(v * w for v, w in zip(d, range(10, 1, -1))) * 10) % 11 % 10
    d2 = (sum(v * w for v, w in zip(d + [d1], range(11, 1, -1))) * 10) % 11 % 10
    return d1, d2


def test_colunas(t):
    for nome, cols in COLUNAS.items():
        assert list(t[nome].columns) == cols, nome


def test_cpf_sempre_invalido(t):
    for cpf in t["clientes"]["cpf"]:
        s = re.sub(r"\D", "", cpf)
        assert len(s) == 11
        assert dv_cpf(s[:9]) != (int(s[9]), int(s[10])), f"CPF com digito valido: {cpf}"


def test_nomes_ficticios(t):
    assert t["clientes"]["nome"].str.match(rf"^({PRIMEIROS}) ").all()


def test_chaves(t):
    ped, cl = t["pedidos"], t["clientes"]
    assert ped["pedido_id"].is_unique and cl["cliente_id"].is_unique
    assert ped["cliente_id"].dropna().isin(cl["cliente_id"]).all()
    assert ped["loja_id"].isin(t["lojas"]["loja_id"]).all()
    assert t["status"]["pedido_id"].isin(ped["pedido_id"]).all()


def test_clima_um_registro_por_dia(t):
    assert t["clima"]["data"].is_unique
    assert set(t["clima"]["condicao"]) <= {"Ensolarado", "Nublado", "Garoa", "Chuvoso", "Sem registro"}
    assert set(t["clima"]["sensacao"]) <= {"Frio", "Ameno", "Quente", "Sem registro"}
