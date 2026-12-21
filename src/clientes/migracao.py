"""Migracao entre segmentos RFV: matriz de transicao (cadeia de Markov), entrada de clientes novos e projecao do mix.

Estados: os 13 segmentos do RFV (Recuperaveis e Inativos incluidos, porque cliente fora da base volta). A matriz e a media das transicoes
observadas entre posicoes consecutivas com o mesmo intervalo (trimestral por padrao).
"""

import itertools

import numpy as np
import pandas as pd

from .rfv import ATIVOS, SEGMENTOS, historico


def posicoes(posicao: pd.Timestamp, inicio: pd.Timestamp, meses: int = 3) -> list[pd.Timestamp]:
    """Fins de mes a cada `meses`, da posicao para tras, enquanto houver 12 meses de base antes (janela do RFV).
    `inicio` aqui e o primeiro dia da base (o RFV usa o aquecimento como historico)."""
    p, out = posicao, []
    while p >= inicio + pd.DateOffset(months=12):
        out.append(p)
        p = (p - pd.DateOffset(months=meses)) + pd.offsets.MonthEnd(0)
    return sorted(out)


def transicoes(hist: pd.DataFrame) -> pd.DataFrame:
    """Pares (segmento em t, segmento em t+1) de clientes que existiam nas duas posicoes, e entradas (novos em t+1)."""
    ps = sorted(hist["posicao"].unique())
    w = hist.pivot(index="cliente_id", columns="posicao", values="segmento")
    linhas = []
    for a, b in itertools.pairwise(ps):
        x = w[[a, b]].dropna(subset=[b])
        linhas.append(
            pd.DataFrame({"de": x[a].astype(object).fillna("Entrada"), "para": x[b].astype(object), "posicao": b})
        )
    return pd.concat(linhas, ignore_index=True)


def matriz(tr: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """(contagens, probabilidades) de transicao entre segmentos; a linha 'Entrada' fica fora da matriz."""
    t = tr[tr["de"] != "Entrada"]
    cont = pd.crosstab(t["de"], t["para"]).reindex(index=SEGMENTOS, columns=SEGMENTOS, fill_value=0)
    return cont, cont.div(cont.sum(axis=1), axis=0).fillna(0)


def entrada_media(tr: pd.DataFrame) -> pd.Series:
    """Clientes novos por periodo, pelo segmento em que aparecem pela primeira vez (media dos periodos)."""
    e = tr[tr["de"] == "Entrada"]
    return e.groupby(["posicao", "para"]).size().unstack(fill_value=0).reindex(columns=SEGMENTOS, fill_value=0).mean()


def projetar(inicial: pd.Series, P: pd.DataFrame, entrada: pd.Series, passos: int) -> pd.DataFrame:
    """n(t+1) = n(t) x P + entrada. Linha 0 = situacao inicial."""
    n = inicial.reindex(SEGMENTOS, fill_value=0).astype(float)
    out = [n]
    for _ in range(passos):
        n = n @ P.reindex(index=SEGMENTOS, columns=SEGMENTOS) + entrada.reindex(SEGMENTOS, fill_value=0)
        out.append(n)
    return pd.DataFrame(out).reset_index(drop=True)


def periodos_ate_sair(P: pd.DataFrame) -> pd.Series:
    """Periodos esperados ate sair da base ativa pela primeira vez (Recuperaveis e Inativos absorventes; matriz fundamental)."""
    Q = P.loc[ATIVOS, ATIVOS].to_numpy()
    N = np.linalg.inv(np.eye(len(ATIVOS)) - Q)
    return pd.Series(N.sum(axis=1), index=ATIVOS, name="periodos_ate_sair")


def historico_posicoes(compras: pd.DataFrame, ps: list[pd.Timestamp]) -> pd.DataFrame:
    return historico(compras, ps)
