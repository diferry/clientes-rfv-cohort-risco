"""Testes das regras de desconto, operacao e risco com casos montados a mao."""

import pandas as pd

from clientes import desconto as ds
from clientes import operacao as op
from clientes import risco as rk


def test_faixas_de_desconto():
    f = ds.faixa(pd.Series([0, None, 0.05, 0.10, 0.15, 0.25, 0.5]))
    assert list(f) == ["sem desconto", "sem desconto", "até 10%", "até 10%", "10 a 20%", "20 a 30%", "mais de 30%"]


def _pedidos(linhas):
    p = pd.DataFrame(linhas, columns=["pedido_id", "data", "hora", "cliente_id", "cancelado"])
    p["data"] = pd.to_datetime(p["data"])
    p["cliente_id"] = p["cliente_id"].astype("Int64")
    for col in ("valor", "desconto"):
        p[col] = 10.0
    p["loja_id"] = 1
    return p


def _status(ids):
    return pd.DataFrame(
        {"pedido_id": ids, "situacao": "Entregue", "seg_total": 3000.0, "gargalo": "Entrega", "faixa_sla": "Dentro SLA"}
    )


def test_cancelado_refeito_no_mesmo_dia_conta_como_volta():
    p = _pedidos([(1, "2023-01-01", 19, 1, True), (2, "2023-01-01", 20, 1, False), (3, "2023-01-02", 20, 1, False)])
    ev = op.eventos(p, _status([1, 2, 3]), pd.Timestamp("2023-12-31")).set_index("pedido_id")
    assert ev.loc[1, "gap"] == 0 and ev.loc[1, "volta"]
    assert ev.loc[2, "gap"] == 1  # pedido valido: a proxima compra e de outro dia


def test_rotulo_de_abandono():
    p = _pedidos([(1, "2023-01-10", 20, 1, False), (2, "2023-02-10", 20, 2, True)])
    r = rk.rotulo(p, pd.Series([1, 2]), pd.Timestamp("2023-01-01"))
    assert list(r) == [0, 1]  # o cliente 2 so teve pedido cancelado: abandonou


def test_regra_de_acao_da_matriz():
    assert rk.acao(0.7, 5).startswith("1")
    assert rk.acao(0.7, 3).startswith("2")
    assert rk.acao(0.5, 4).startswith("3")
    assert rk.acao(0.7, 1).startswith("4")
    assert rk.acao(0.1, 5).startswith("5")
    assert rk.acao(0.1, 2).startswith("6")


def test_motivo_em_texto_com_plural_e_virgula():
    assert rk._texto("compras_90", 1) == "só 1 compra nos últimos 90 dias"
    assert rk._texto("compras_90", 3) == "só 3 compras nos últimos 90 dias"
    assert rk._texto("atraso_relativo", 2.5) == "silêncio de 2,5× o intervalo habitual"
    assert rk._texto("intervalo_medio", float("nan")) == "uma compra só em 12 meses"


def test_positivacao_e_chance_pelo_silencio():
    import pandas as pd

    from clientes import novos

    pos = pd.Timestamp("2023-12-31")
    b = pd.DataFrame(
        {
            "cliente_id": [1, 2, 3, 4],
            "primeira": pd.to_datetime(["2023-01-01", "2023-01-01", "2023-01-01", "2023-12-20"]),
            "dias_ate_2a": [5.0, 40.0, None, None],
        }
    )
    b["dias_desde_1a"] = (pos - b["primeira"]).dt.days
    b["maduro"] = b["dias_desde_1a"] >= novos.JANELA
    b["positivou"] = b["dias_ate_2a"].le(novos.JANELA)
    b["status"] = ["positivou", "positivou", "não positivou", "na janela"]
    cur = novos.chance_pelo_silencio(b)
    assert abs(cur.loc[0, "chance"] - 2 / 3) < 1e-9  # no dia da compra, 2 de 3 maduros positivam
    assert cur.loc[10, "chance"] == 0.5  # quem passou de 10 dias sem voltar: 1 de 2
    assert cur.loc[50, "chance"] == 0  # depois de 40 dias, so sobra quem nao voltou
    s = novos.pontuar_na_janela(b, cur)
    assert list(s.index) == [3] and s.iloc[0] == cur.loc[11, "chance"]


def test_perdas_atribuicao_fecha_com_a_perda():
    import pandas as pd

    from clientes import perdas

    r = pd.DataFrame(
        {
            "cliente_id": [1, 2, 3],
            "perda_esperada": [100.0, 50.0, 10.0],
            "shap_recencia": [0.6, 0.0, -0.2],
            "shap_compras_90": [0.2, 0.0, -0.1],
            "shap_pct_lentas": [0.2, 0.3, -0.1],
        }
    )
    for c in [
        "atraso_relativo",
        "tendencia",
        "compras_365",
        "intervalo_medio",
        "regularidade",
        "minutos_ultima",
        "cancelados_90",
    ]:
        r[f"shap_{c}"] = 0.0
    a = perdas.atribuir(r)
    assert abs(a["perda_atribuida"].sum() - 160.0) < 1e-6
    por = a.groupby("cliente_id")["perda_atribuida"].sum()
    assert abs(por[1] - 100) < 1e-6 and abs(por[3] - 10) < 1e-6
    assert set(a.loc[a["cliente_id"] == 2, "causa"]) == {"Entrega lenta"}
    assert set(a.loc[a["cliente_id"] == 3, "causa"]) == {perdas.SEM_CAUSA}
    princ = perdas.causa_principal(a)
    assert princ[1] == "Silêncio (dias sem comprar)"


def test_sem_desconto_so_para_quem_usa_desconto():
    import pandas as pd

    from clientes import perdas

    ev = pd.DataFrame(
        {
            "pedido_id": [1, 2, 3, 4, 5, 6],
            "cliente_id": [1, 1, 1, 2, 2, 2],
            "data": pd.to_datetime(["2023-01-01", "2023-02-01", "2023-03-01"] * 2),
            "desconto": [5.0, 5.0, 0.0, 0.0, 0.0, 0.0],
            "cancelado": [False] * 6,
        }
    )
    m = perdas.marcar_sem_desconto(ev)
    # primeiro pedido e quem nao usa desconto ficam fora do teste (vazio)
    assert m["sem_desconto"].isna().tolist() == [True, False, False, True, True, True]
    assert m["sem_desconto"].iloc[1] == False and m["sem_desconto"].iloc[2] == True


def test_campanha_se_paga_exatamente_no_uplift_de_equilibrio():
    import pandas as pd

    from clientes import campanhas as cp

    pub = pd.DataFrame(
        {
            "chance_natural": [0.10, 0.60],
            "ticket": [40.0, 40.0],
            "valor_piso": [40.0, 40.0],
            "valor_teto": [150.0, 300.0],
        },
        index=["Recuperáveis", "Em risco"],
    )
    n = pd.Series({"Recuperáveis": 1000, "Em risco": 100})
    for desconto, valor in [(0.0, "piso"), (0.10, "piso"), (0.15, "teto")]:
        eq = cp.equilibrio(pub, desconto, valor, custo_contato=0.15, margem=0.30)
        for seg, u in eq.dropna().items():
            s = cp.simular(pub.loc[[seg]], n, u, desconto, valor, custo_contato=0.15, margem=0.30)
            assert abs(s["resultado"].iloc[0]) < 1e-6
    # cupom de 15% sobre R$ 40 (R$ 6) com margem de 30% sobre a compra (R$ 12): u* = (0,15 + 6 x 0,6) / 6 = 62,5 p.p.
    assert abs(cp.equilibrio(pub, 0.15, "piso", 0.15, 0.30)["Em risco"] - 62.5) < 1e-9
    # cupom maior que a margem de uma volta: nunca se paga
    assert cp.equilibrio(pub, 0.40, "piso", 0.15, 0.30).isna().all()


def test_cupom_cobra_de_quem_ja_voltaria():
    import pandas as pd

    from clientes import campanhas as cp

    pub = pd.DataFrame(
        {"chance_natural": [0.5], "ticket": [40.0], "valor_piso": [40.0], "valor_teto": [100.0]}, index=["A"]
    )
    s = cp.simular(pub, pd.Series({"A": 100}), 0.0, 0.10, custo_contato=0.0)
    assert s["voltas_a_mais"].iloc[0] == 0
    assert abs(s["custo_cupom"].iloc[0] - 100 * 0.5 * 4.0) < 1e-9
    assert s["resultado"].iloc[0] < 0


def test_tamanho_do_teste_bate_com_a_formula_classica():
    from clientes import campanhas as cp

    # 10% contra 15%, bilateral 5%, poder 80%, grupos iguais: ~686 por grupo
    n = cp.tamanho_do_teste(0.10, 5.0)
    assert 1360 <= n <= 1380
    assert cp.tamanho_do_teste(0.10, 2.0) > cp.tamanho_do_teste(0.10, 5.0) > cp.tamanho_do_teste(0.10, 10.0)


def _trimestre_simples():
    import numpy as np
    import pandas as pd

    from clientes import previsao as pv
    from clientes.rfv import SEGMENTOS

    rng = np.random.default_rng(1)
    cont = pd.DataFrame(
        rng.integers(1, 20, (len(SEGMENTOS), len(SEGMENTOS))), index=SEGMENTOS, columns=SEGMENTOS
    ).astype(float)
    return pv.Trimestre(
        contagem=cont,
        entrada=pd.Series(10.0, index=SEGMENTOS),
        receita_seg=pd.Series(100.0, index=SEGMENTOS),
        clientes_seg=pd.Series(10.0, index=SEGMENTOS),
        receita_entrada=50.0,
    )


def test_campanha_na_matriz_sobe_a_volta_e_mantem_as_linhas():
    from clientes import previsao as pv
    from clientes.rfv import ATIVOS

    P = _trimestre_simples().P
    Q = pv.com_campanha(P, {"Recuperáveis": 5.0, "Campeões": 3.0})
    assert abs(Q.sum(axis=1) - 1).max() < 1e-12
    assert abs(Q.loc["Recuperáveis", ATIVOS].sum() - (P.loc["Recuperáveis", ATIVOS].sum() + 0.05)) < 1e-12
    assert (Q.drop(index=["Recuperáveis", "Campeões"]) == P.drop(index=["Recuperáveis", "Campeões"])).all().all()


def test_projecao_sem_campanha_e_a_cadeia_de_markov():
    import pandas as pd

    from clientes import previsao as pv
    from clientes.rfv import ATIVOS, SEGMENTOS

    t = _trimestre_simples()
    n0 = pd.Series(100.0, index=SEGMENTOS)
    pr = pv.projetar(n0, [t], pv.Cenario("sem campanha", {}, {}), pd.Series(dtype=float), passos=2, n_sim=0)
    n1 = n0 @ t.P + t.entrada
    n2 = n1 @ t.P + t.entrada
    assert abs(pr.loc[0, "base_ativa"] - n1[ATIVOS].sum()) < 1e-9
    assert abs(pr.loc[1, "base_ativa"] - n2[ATIVOS].sum()) < 1e-9
    assert abs(pr.loc[0, "receita"] - (100.0 * 10 * len(SEGMENTOS) + 50.0)) < 1e-9
    assert pr["custo"].eq(0).all()
