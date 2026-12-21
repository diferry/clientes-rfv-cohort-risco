"""Dados das telas HTML: cabem na medida DAX e conversam entre si (mesma carteira em todas as telas)."""

import json

import pytest

from clientes import rfv, telas

pytestmark = pytest.mark.skipif(
    not (telas.PASTA / "fPedido.parquet").exists(), reason="rode antes: uv run python -m clientes.exportar"
)


@pytest.fixture(scope="module")
def d():
    return {k: telas.comum() | f() for k, f in telas.TELAS.items()}


def test_json_seguro_para_a_medida(d):
    for chave, x in d.items():
        txt = json.dumps(x, ensure_ascii=False, separators=(",", ":"))
        for ruim in ("`", "\\", "${", "\n"):
            assert ruim not in txt, f"{chave}: {ruim!r}"


def test_mesma_carteira_na_capa_no_rfv_e_na_campanha(d):
    seg = {s[0]: s[1] for s in d["rfv"]["seg"]}
    assert sum(seg.values()) == d["capa"]["clientes"]
    assert sum(seg[s] for s in rfv.ATIVOS) == d["capa"]["ativos"]
    assert sum(g[2] for g in d["rfv"]["grade"]) == d["capa"]["ativos"]
    assert {s[0]: s[2] for s in d["camp"]["seg"]} == seg
    assert sum(d["rfv"]["evo"][-1]) == d["capa"]["clientes"]


def test_risco_e_perdas_somam_igual(d):
    assert len(d["risco"]["cli"]) == d["perdas"]["clientes"] == d["capa"]["risco_n"]
    # capa, risco e perdas mostram o mesmo total (sem arredondar duas vezes perto de uma fronteira)
    assert sum(c[4] for c in d["risco"]["cli"]) == pytest.approx(d["perdas"]["total"], abs=0.05)
    assert d["capa"]["perda"] == d["perdas"]["total"]
    cruz = sum(v for linha in d["perdas"]["cruz"] for v in linha if v is not None)
    assert cruz == pytest.approx(d["perdas"]["total"], abs=5)


def test_cohort_nao_preenche_o_futuro(d):
    c = d["coh"]
    for linha, idade in zip(c["todas"], c["idade"], strict=True):
        assert all(v is None for v in linha[idade + 1 :])
        assert linha[0] > 0


def test_cubo_rfv_soma_a_base_ativa(d):
    cubo = d["rfv"]["cubo"]
    assert sum(c[3] for c in cubo) == d["capa"]["ativos"]
    assert {c[2] for c in cubo} <= {1, 2, 3, 4, 5}  # toda a base ativa tem nota de ticket
    notas = [x[0] for x in d["rfv"]["cortes_ticket"]]
    assert notas == [1, 2, 3, 4, 5]


def test_todo_segmento_tem_perfil(d):
    for tela in ("rfv", "camp"):
        p = d[tela]["perfis"]
        assert set(p) == set(d["rfv"]["nomes"])
        assert all(len(v) == 7 and all(v) for v in p.values())


def test_funil_decrescente(d):
    et = d["novos"]["funil"]["etapas"]
    n = [e[2] for e in et]
    assert n == sorted(n, reverse=True) and n[0] > 0
    assert et[0][4] == 1


def test_sankey_conserva_clientes(d):
    t = d["mig"]["traj"]
    total = [0] * len(t["etapas"])
    chega = [0] * len(t["etapas"])
    for etapa, _, _, n in t["fluxos"]:
        total[etapa] += n
        chega[etapa + 1] += n
    assert len(set(total[:-1])) == 1  # todo cliente sai de cada etapa
    assert chega[1:] == [total[0]] * (len(t["etapas"]) - 1)  # e chega em cada etapa seguinte


def test_bcg_quadrantes_somam_os_pontos(d):
    b = d["camp"]["bcg"]
    assert sum(q[4] for q in b["quad"]) == len(b["pontos"]) == d["capa"]["risco_n"]


def test_plano_otimo_respeita_o_orcamento(d):
    m = d["metas"]
    custo = sum(p[5] for p in m["plano"])
    assert custo <= m["orcamento"] + 1
    assert sum(p[8] for p in m["plano"]) >= 0  # nunca pior que nao fazer nada
    for i in ("captacao", "positivacao", "retencao", "recuperacao"):
        base, _, ideal, meta, *_ = m["metas"][i]
        assert meta > 0 and ideal is not None
        if i != "captacao":
            assert ideal >= base - 1e-9  # o plano so acrescenta voltas
