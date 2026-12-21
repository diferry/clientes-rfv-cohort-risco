"""Testes das funcoes de RFV e cohort com casos pequenos, montados a mao."""

import pandas as pd

from clientes import cohort, rfv

POS = pd.Timestamp("2023-06-30")


def compras(linhas):
    """linhas: (cliente_id, 'AAAA-MM-DD', valor)"""
    df = pd.DataFrame(linhas, columns=["cliente_id", "data", "valor"])
    df["data"] = pd.to_datetime(df["data"])
    df["pedido_id"] = range(1, len(df) + 1)
    df["loja_id"], df["canal"], df["desconto"] = 1, "iFood", 0.0
    return df.sort_values(["cliente_id", "data"]).reset_index(drop=True)


def test_notas_nos_cortes():
    d = pd.Series([0, 7, 8, 14, 15, 21, 22, 30, 31, 90, 91])
    assert rfv.nota_recencia(d).tolist() == [5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]
    f = pd.Series([0, 1, 2, 4, 5, 8, 9, 12, 13])
    assert rfv.nota_frequencia(f).tolist() == [0, 1, 2, 2, 3, 3, 4, 4, 5]


def test_rfv_segmentos():
    semanal = [
        (1, (POS - pd.Timedelta(days=7 * i)).strftime("%Y-%m-%d"), 50) for i in range(20)
    ]  # toda semana, ultima hoje
    sumiu = [
        (2, (POS - pd.Timedelta(days=40 + 7 * i)).strftime("%Y-%m-%d"), 50) for i in range(15)
    ]  # bom, mas 40 dias fora
    uma_vez = [(3, "2023-06-28", 30)]
    antigo = [(4, "2022-01-10", 30)]
    recuperavel = [(5, (POS - pd.Timedelta(days=120)).strftime("%Y-%m-%d"), 30)]
    t = rfv.rfv(compras(semanal + sumiu + uma_vez + antigo + recuperavel), POS).set_index("cliente_id")
    assert t.loc[1, "segmento"] == "Campeões" and t.loc[1, "frequencia"] == 20
    assert t.loc[2, "segmento"] == "Não pode perder" and t.loc[2, "recencia"] == 40
    assert t.loc[3, "segmento"] == "Novos clientes"
    assert t.loc[4, "segmento"] == "Inativos"
    assert t.loc[5, "segmento"] == "Recuperáveis"


def test_config_valida_cortes(tmp_path):
    from clientes import config

    ruim = tmp_path / "n.toml"
    ruim.write_text(
        "[rfv]\nrecencia_ate=[14,7,21,30,90]\nrecuperavel_ate=180\nfrequencia_minima=[13,9,5,2,1]\njanela=365\n",
        encoding="utf-8",
    )
    try:
        config.carregar(ruim)
    except ValueError:
        return
    raise AssertionError("cortes fora de ordem deveriam falhar")


def test_frequencia_conta_dias_e_nao_pedidos():
    t = rfv.rfv(compras([(1, "2023-06-29", 10), (1, "2023-06-29", 20), (1, "2023-06-20", 5)]), POS)
    assert t.loc[0, "frequencia"] == 2 and t.loc[0, "valor"] == 35


def test_cohort_e_situacao():
    c = compras(
        [
            (1, "2023-01-05", 10),
            (1, "2023-02-10", 10),
            (1, "2023-04-01", 10),  # safra jan: M0, M1, M3
            (2, "2023-01-20", 10),  # safra jan: so M0
            (3, "2022-11-01", 10),
            (3, "2023-02-01", 10),  # antigo (aquecimento)
        ]
    )
    saf = cohort.safras(c, pd.Timestamp("2023-01-01"))
    assert saf.set_index("cliente_id")["antigo"].tolist() == [False, False, True]
    ativ = cohort.atividade(c, saf)
    m = cohort.matriz(ativ)
    assert m.loc[pd.Period("2023-01", "M"), [0, 1, 3]].tolist() == [2, 1, 1]
    s = cohort.situacao_mensal(ativ)
    fev = s.loc[pd.Period("2023-02", "M")]
    assert (fev["novos"], fev["recorrentes"], fev["recuperados"], fev["perdidos"]) == (0, 1, 1, 1)
    abr = s.loc[pd.Period("2023-04", "M")]
    assert (abr["recuperados"], abr["perdidos"]) == (1, 0)


def test_funil_so_safras_maduras():
    c = compras([(1, "2023-01-05", 10), (1, "2023-01-20", 10), (2, "2023-06-25", 10)])
    saf = cohort.safras(c, pd.Timestamp("2023-01-01"))
    f = cohort.funil(c, saf, POS, janelas=(30,), degraus=(1, 2))
    assert f.loc[30, "clientes"] == 1 and f.loc[30, "2+"] == 1.0  # a safra de junho ainda nao completou 30 dias
