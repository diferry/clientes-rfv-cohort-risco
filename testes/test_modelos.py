"""Testes dos modulos de sobrevivencia e migracao com bases montadas a mao."""

import numpy as np
import pandas as pd

from clientes import migracao as mg
from clientes import sobrevivencia as sv


def test_matriz_de_transicao_soma_um():
    tr = pd.DataFrame(
        {
            "de": ["Campeões", "Campeões", "Campeões", "Inativos"],
            "para": ["Campeões", "Leais", "Inativos", "Inativos"],
        }
    )
    _, P = mg.matriz(tr)
    assert np.allclose(P.loc[["Campeões", "Inativos"]].sum(axis=1), 1)
    assert (P.drop(index=["Campeões", "Inativos"]).sum(axis=1) == 0).all()  # sem observacao, linha zerada
    assert P.loc["Campeões", "Leais"] == 1 / 3


def test_tempo_ate_sair_da_base_ativa():
    tr = pd.DataFrame({"de": ["Campeões", "Campeões", "Inativos"], "para": ["Campeões", "Inativos", "Inativos"]})
    _, P = mg.matriz(tr)
    t = mg.periodos_ate_sair(P)
    # metade fica, metade cai: tempo esperado de 2 trimestres
    assert abs(t["Campeões"] - 2) < 1e-9


def test_segunda_compra_censura_quem_nao_voltou():
    pos = pd.Timestamp("2023-12-31")
    c = pd.DataFrame(
        {
            "cliente_id": [1, 1, 2],
            "data": pd.to_datetime(["2023-01-01", "2023-01-11", "2023-06-01"]),
        }
    )
    saf = pd.DataFrame(
        {"cliente_id": [1, 2], "primeira": pd.to_datetime(["2023-01-01", "2023-06-01"]), "antigo": False}
    )
    d = sv.ate_segunda_compra(c, saf, pos).set_index("cliente_id")
    assert d.loc[1, "evento"] == 1 and d.loc[1, "duracao"] == 10
    assert d.loc[2, "evento"] == 0 and d.loc[2, "duracao"] == (pos - pd.Timestamp("2023-06-01")).days
