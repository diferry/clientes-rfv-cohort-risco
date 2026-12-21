"""Cesta, fidelidade e o registro de tecnicas: os itens fecham com o pedido e as contas do simulador se sustentam."""

from pathlib import Path

import pandas as pd
import pytest

from clientes import cesta, dados, fidelidade
from clientes.tecnicas import TECNICAS

RAIZ = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def t():
    tab = dados.carregar()
    _, inicio, pos = dados.periodo(tab["pedidos"])
    c = dados.compras(tab["pedidos"][tab["pedidos"]["data"] <= pos])
    return tab, inicio, pos, c


def test_todo_notebook_esta_no_painel_tecnico():
    nbs = {p.name[:2] for p in (RAIZ / "notebooks").glob("[0-9][0-9]_*.ipynb")}
    assert nbs <= {x[0] for x in TECNICAS}
    assert all(len(x) == 7 and x[1] and x[3] and x[4] for x in TECNICAS)


def test_itens_fecham_com_o_pedido(t):
    tab = t[0]
    it, p = tab["itens"], tab["pedidos"]
    assert it["pedido_id"].isin(p["pedido_id"]).all()
    m = it.groupby("pedido_id")["valor"].sum() / p.set_index("pedido_id")["valor"]
    m = m.dropna()
    assert m.median() == pytest.approx(1, abs=0.02)  # o ruido da mascara e o mesmo no pedido e nos itens


def test_regras_tem_lift_acima_de_1_e_confianca_coerente(t):
    tab, _, pos, _ = t
    c = cesta.cestas(tab["pedidos"], tab["itens"], pos)
    r = cesta.regras(c, "categorias", 0.002)
    assert len(r) and (r["lift"] >= 1).all()
    x = r.iloc[0]
    com_x = c["categorias"].map(lambda s: x["x"] in s)
    ambos = c["categorias"].map(lambda s: x["x"] in s and x["y"] in s)
    assert x["confianca"] == pytest.approx(ambos.sum() / com_x.sum(), rel=1e-6)


def test_programa_de_fidelidade_empata_no_uplift_de_empate(t):
    _, _, pos, c = t
    sem = fidelidade.programa(c, pos, uplift=0.0)
    assert sem["resultado"] < 0  # sem frequencia a mais, o brinde e so custo (quem ja viria tambem ganha)
    p = fidelidade.programa(c, pos)
    assert fidelidade.programa(c, pos, uplift=p["empate"])["resultado"] >= 0
    assert fidelidade.programa(c, pos, uplift=p["empate"] - 0.001)["resultado"] < 0


def test_identificacao_por_tipo_soma_o_total(t):
    tab, _, pos, _ = t
    i = fidelidade.identificacao(tab["pedidos"], pos)
    assert i["tipos"]["pedidos"].sum() == i["total"]
    ponderada = (i["tipos"]["pedidos"] * i["tipos"]["ident"]).sum() / i["total"]
    assert ponderada == pytest.approx(i["ident"])
    assert isinstance(i["meses"], pd.Series)
