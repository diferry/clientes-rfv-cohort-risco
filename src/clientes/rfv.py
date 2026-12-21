"""RFV: recencia, frequencia e valor de cada cliente numa data de posicao.

Regra principal: cortes de negocio em config/negocio.toml (no case, food service com habito semanal a mensal):
  recencia   = dias desde a ultima compra          -> nota 5 ate 7 dias, 4 ate 14, 3 ate 21, 2 ate 30, 1 ate 90
               fora da base ativa: Recuperaveis ate 180 dias, Inativos acima
  frequencia = dias com compra na janela (365)     -> nota 5 com 13 ou mais, 4 de 9 a 12, 3 de 5 a 8, 2 de 2 a 4, 1 com 1
  valor      = gasto na janela                     -> nota 1 a 5 por quintil do ticket por dia de compra (so descreve)
O segmento sai da grade recencia x frequencia (SEGMENTO_POR_NOTA). Ha tambem a versao por quintis, para comparar.
"""

import itertools

import numpy as np
import pandas as pd

from .config import CFG

RECENCIA_ATE = CFG["rfv"]["recencia_ate"]
RECUPERAVEL_ATE = CFG["rfv"]["recuperavel_ate"]
FREQUENCIA_MINIMA = CFG["rfv"]["frequencia_minima"]
JANELA = CFG["rfv"]["janela"]

SEGMENTOS = [
    "Campeões",
    "Leais",
    "Fiéis em potencial",
    "Novos clientes",
    "Promissores",
    "Em atenção",
    "Hibernando",
    "Em risco",
    "Não pode perder",
    "Dormentes",
    "Perdidos",
    "Recuperáveis",
    "Inativos",
]
# fora da base ativa (sem compra dentro do ultimo corte de recencia)
FORA_DA_BASE = ["Recuperáveis", "Inativos"]
ATIVOS = [s for s in SEGMENTOS if s not in FORA_DA_BASE]

# grade padrao de RFM: (nota de recencia, nota de frequencia) -> segmento
SEGMENTO_POR_NOTA = {
    (5, 5): "Campeões",
    (3, 4): "Leais",
    (3, 5): "Leais",
    (4, 4): "Leais",
    (4, 5): "Leais",
    (5, 4): "Leais",
    (4, 2): "Fiéis em potencial",
    (4, 3): "Fiéis em potencial",
    (5, 2): "Fiéis em potencial",
    (5, 3): "Fiéis em potencial",
    (5, 1): "Novos clientes",
    (4, 1): "Promissores",
    (3, 3): "Em atenção",
    (3, 1): "Hibernando",
    (3, 2): "Hibernando",
    (1, 3): "Em risco",
    (1, 4): "Em risco",
    (2, 3): "Em risco",
    (2, 4): "Em risco",
    (2, 5): "Em risco",
    (1, 5): "Não pode perder",
    (2, 2): "Dormentes",
    (1, 1): "Perdidos",
    (1, 2): "Perdidos",
    (2, 1): "Perdidos",
}

CAMPOS_PERFIL = ("quem", "representa", "objetivo", "campanha", "oferta", "canal", "kpi")
# perfil e campanha de cada segmento: texto de negocio em config/negocio.toml ([segmentos."<nome>"])
PERFIS = {s: CFG["segmentos"][s] for s in CFG["segmentos"]}
_faltam = [s for s in SEGMENTOS if s not in PERFIS or any(not PERFIS[s].get(c) for c in CAMPOS_PERFIL)]
if _faltam:
    raise ValueError(f"config/negocio.toml: perfil incompleto ou ausente para {_faltam} (campos {CAMPOS_PERFIL})")
ACAO = {s: f"{PERFIS[s]['quem']} {PERFIS[s]['campanha']}" for s in SEGMENTOS}


def nota_recencia(dias: pd.Series) -> pd.Series:
    return pd.Series(np.select([dias <= c for c in RECENCIA_ATE], [5, 4, 3, 2, 1], 0), index=dias.index)


def nota_frequencia(f: pd.Series) -> pd.Series:
    return pd.Series(np.select([f >= m for m in FREQUENCIA_MINIMA], [5, 4, 3, 2, 1], 0), index=f.index)


def quintil(s: pd.Series, maior_melhor: bool = True) -> pd.Series:
    """Nota 1 a 5 por quintil (empates resolvidos pela ordem, para os quintis terem o mesmo tamanho)."""
    if s.empty:
        return pd.Series(dtype=int, index=s.index)
    r = s.rank(method="first", ascending=maior_melhor)
    return np.ceil(r / len(s) * 5).clip(1, 5).astype(int)


def rfv(compras: pd.DataFrame, posicao: pd.Timestamp) -> pd.DataFrame:
    """Uma linha por cliente com compra ate a posicao: recencia, frequencia, valor, ticket, notas e segmento."""
    c = compras[compras["data"] <= posicao]
    ult = c.groupby("cliente_id").agg(ultima=("data", "max"), loja_ultima=("loja_id", "last"))
    jan = c[c["data"] >= posicao - pd.Timedelta(days=JANELA)]
    w = jan.groupby("cliente_id").agg(frequencia=("data", "nunique"), valor=("valor", "sum"))
    r = ult.join(w, how="left").fillna({"frequencia": 0, "valor": 0.0})
    r["frequencia"] = r["frequencia"].astype(int)
    r["recencia"] = (posicao - r["ultima"]).dt.days
    r["ticket"] = np.where(r["frequencia"] > 0, r["valor"] / r["frequencia"].clip(lower=1), 0.0)
    r["nota_r"] = nota_recencia(r["recencia"])
    r["nota_f"] = nota_frequencia(r["frequencia"])
    ativos = (r["nota_r"] > 0) & (r["valor"] > 0)
    r["nota_v"] = 0
    r.loc[ativos, "nota_v"] = quintil(r.loc[ativos, "ticket"])
    seg = [SEGMENTO_POR_NOTA.get((a, b), "Inativos") for a, b in zip(r["nota_r"], r["nota_f"])]
    fora = np.where(r["recencia"] <= RECUPERAVEL_ATE, "Recuperáveis", "Inativos")
    r["segmento"] = pd.Categorical(np.where(ativos, seg, fora), categories=SEGMENTOS, ordered=True)
    return r.reset_index()


def rfv_quintis(tab: pd.DataFrame) -> pd.DataFrame:
    """Notas por quintil sobre os clientes ativos (comparacao com a regra de negocio)."""
    a = tab[tab["segmento"].isin(ATIVOS)].copy()
    a["q_r"] = quintil(a["recencia"], maior_melhor=False)
    a["q_f"] = quintil(a["frequencia"])
    a["q_v"] = quintil(a["valor"])
    return a


def resumo_segmentos(tab: pd.DataFrame) -> pd.DataFrame:
    """Clientes, % da base ativa, valor em 12 meses e medias por segmento."""
    g = tab.groupby("segmento", observed=False).agg(
        clientes=("cliente_id", "size"),
        valor_12m=("valor", "sum"),
        recencia_media=("recencia", "mean"),
        frequencia_media=("frequencia", "mean"),
    )
    ativos = g.loc[ATIVOS]
    g["pct_ativos"] = (g["clientes"] / ativos["clientes"].sum()).where(g.index.isin(ATIVOS))
    g["pct_valor"] = (g["valor_12m"] / ativos["valor_12m"].sum()).where(g.index.isin(ATIVOS))
    return g


def historico(compras: pd.DataFrame, posicoes: list[pd.Timestamp]) -> pd.DataFrame:
    """Segmento de cada cliente em varias datas de posicao (base da migracao entre segmentos)."""
    return pd.concat(
        [rfv(compras, p)[["cliente_id", "segmento"]].assign(posicao=p) for p in posicoes], ignore_index=True
    )


def validar_cortes(
    compras: pd.DataFrame, posicoes: list[pd.Timestamp], horizonte: int = 90
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Chance de comprar nos `horizonte` dias seguintes por faixa de recencia e de frequencia, em varias posicoes.

    E a evidencia para escolher os cortes de outro negocio: um bom corte separa faixas com chance de volta diferente.
    Recencia em faixas finas (cada corte do config e os intermediarios); frequencia so entre os clientes ativos.
    """
    dias = compras[["cliente_id", "data"]].drop_duplicates()
    linhas = []
    for p in posicoes:
        r = rfv(compras[compras["data"] <= p], p)
        futuro = dias[(dias["data"] > p) & (dias["data"] <= p + pd.Timedelta(days=horizonte))]["cliente_id"].unique()
        linhas.append(r[["recencia", "frequencia"]].assign(volta=r["cliente_id"].isin(futuro)))
    h = pd.concat(linhas, ignore_index=True)
    ate = sorted(set(RECENCIA_ATE + [60, RECUPERAVEL_ATE, 365]))
    rot_r = [f"até {ate[0]}"] + [f"{x + 1} a {y}" for x, y in itertools.pairwise(ate)] + [f"mais de {ate[-1]}"]
    rec = (
        h.groupby(pd.cut(h["recencia"], [-1, *ate, np.inf], labels=rot_r), observed=True)["volta"]
        .agg(chance_de_volta="mean", observacoes="size")
        .rename_axis("dias sem comprar")
    )
    a = h[h["recencia"] <= RECENCIA_ATE[-1]]
    mins = sorted(FREQUENCIA_MINIMA)
    rot_f = [str(x) if y - x == 1 else f"{x} a {y - 1}" for x, y in itertools.pairwise(mins)] + [f"{mins[-1]} ou mais"]
    freq = (
        a.groupby(pd.cut(a["frequencia"], [m - 0.5 for m in mins] + [np.inf], labels=rot_f), observed=True)["volta"]
        .agg(chance_de_volta="mean", observacoes="size")
        .assign(pct_dos_ativos=lambda d: d["observacoes"] / d["observacoes"].sum())
        .rename_axis("dias com compra na janela")
    )
    return rec, freq
