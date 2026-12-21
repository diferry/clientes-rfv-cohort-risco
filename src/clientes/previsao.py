"""Previsao da carteira em 3, 6 e 12 meses, com e sem campanhas.

Modelo: cadeia de Markov trimestral entre os 13 segmentos do RFV (notebook 06) mais a entrada de clientes novos.
Estar na base ativa daqui a 3 meses e ter comprado no trimestre; por isso a campanha entra na matriz como aumento da
chance de ir para um segmento ativo (o mesmo uplift do simulador, notebook 12), tirado proporcionalmente dos destinos
fora da base.

Cada par de posicoes (fim de mes p, p + 3 meses) da um "trimestre observado": matriz de transicao, entrada de novos,
receita por cliente de cada segmento de origem e receita dos novos. A projecao central usa os pares somados; a faixa
sorteia um trimestre observado a cada passo (Monte Carlo), o que carrega a variacao entre meses e estacoes.
"""

from dataclasses import dataclass

import numpy as np
import pandas as pd

from . import campanhas, rfv
from .rfv import ATIVOS, FORA_DA_BASE, SEGMENTOS

MESES = 3
HORIZONTE = 4  # passos de 3 meses: 12 meses


@dataclass
class Trimestre:
    contagem: pd.DataFrame  # transicoes de -> para (clientes)
    entrada: pd.Series  # novos por segmento em que aparecem
    receita_seg: pd.Series  # receita total no trimestre por segmento de origem
    clientes_seg: pd.Series  # clientes por segmento de origem
    receita_entrada: float  # receita dos novos no trimestre

    @property
    def P(self) -> pd.DataFrame:
        return self.contagem.div(self.contagem.sum(axis=1), axis=0).fillna(0)

    @property
    def receita_por_cliente(self) -> pd.Series:
        return (self.receita_seg / self.clientes_seg).fillna(0)


def posicoes_mensais(ini: pd.Timestamp, posicao: pd.Timestamp) -> list[pd.Timestamp]:
    """Fins de mes com 12 meses de base antes (RFV completo), ate a posicao."""
    primeiro = (ini + pd.DateOffset(months=12)) + pd.offsets.MonthEnd(0)
    return list(pd.date_range(primeiro, posicao, freq="ME"))


def segmentos(compras: pd.DataFrame, ps: list[pd.Timestamp]) -> dict[pd.Timestamp, pd.Series]:
    return {p: rfv.rfv(compras, p).set_index("cliente_id")["segmento"].astype(object) for p in ps}


def trimestres(compras: pd.DataFrame, segs: dict[pd.Timestamp, pd.Series]) -> dict[pd.Timestamp, Trimestre]:
    """Um trimestre observado para cada posicao p que tem p + 3 meses na lista. Chave = fim do trimestre."""
    out = {}
    for p, a in segs.items():
        q = (p + pd.DateOffset(months=MESES)) + pd.offsets.MonthEnd(0)
        if q not in segs:
            continue
        b = segs[q]
        cont = pd.crosstab(a, b.reindex(a.index)).reindex(index=SEGMENTOS, columns=SEGMENTOS, fill_value=0)
        novos = b.index.difference(a.index)
        jan = compras[(compras["data"] > p) & (compras["data"] <= q)]
        rec = jan.groupby("cliente_id")["valor"].sum()
        out[q] = Trimestre(
            contagem=cont,
            entrada=b.loc[novos].value_counts().reindex(SEGMENTOS, fill_value=0).astype(float),
            receita_seg=rec.reindex(a.index, fill_value=0).groupby(a).sum().reindex(SEGMENTOS, fill_value=0),
            clientes_seg=a.value_counts().reindex(SEGMENTOS, fill_value=0).astype(float),
            receita_entrada=float(rec.reindex(novos, fill_value=0).sum()),
        )
    return out


def somar(ts: list[Trimestre]) -> Trimestre:
    """Trimestre medio: contagens e receitas somadas (pesa cada trimestre pelo tamanho), entrada media."""
    return Trimestre(
        contagem=sum(t.contagem for t in ts),
        entrada=sum(t.entrada for t in ts) / len(ts),
        receita_seg=sum(t.receita_seg for t in ts),
        clientes_seg=sum(t.clientes_seg for t in ts),
        receita_entrada=float(np.mean([t.receita_entrada for t in ts])),
    )


def com_campanha(P: pd.DataFrame, uplift_pp: dict[str, float]) -> pd.DataFrame:
    """Matriz com a chance de ir para a base ativa aumentada em `uplift_pp` nos segmentos alvo."""
    P = P.copy()
    for s, u in uplift_pp.items():
        a = P.loc[s, ATIVOS].sum()
        novo = min(a + u / 100, 1.0)
        if a > 0:
            P.loc[s, ATIVOS] *= novo / a
        if a < 1:
            P.loc[s, FORA_DA_BASE] *= (1 - novo) / (1 - a)
    return P


@dataclass
class Cenario:
    nome: str
    uplift_pp: dict  # segmento -> p.p.
    desconto: dict  # segmento -> fracao do ticket


def cenarios(K: dict = campanhas.P) -> list[Cenario]:
    """Os tres cenarios do case, com as hipoteses de config/negocio.toml [campanha]."""
    todos = {s: K["uplift_contato"] for s in SEGMENTOS}
    recup = {s: K["uplift_cupom"] for s in FORA_DA_BASE}
    return [
        Cenario("sem campanha", {}, {}),
        Cenario("contato sem cupom", todos, {}),
        Cenario("contato + cupom na recuperação", {**todos, **recup}, {s: K["desconto"] for s in FORA_DA_BASE}),
    ]


def projetar(
    inicial: pd.Series,
    ts: list[Trimestre],
    cen: Cenario,
    ticket: pd.Series,
    passos: int = HORIZONTE,
    n_sim: int = 1000,
    seed: int = 0,
    custo_contato: float = campanhas.P["custo_contato"],
) -> pd.DataFrame:
    """Uma linha por simulacao x passo: base ativa, clientes por segmento, receita e custo da campanha no trimestre.

    sim = 0 e a projecao central (trimestre medio em todo passo); as outras sorteiam um trimestre observado por passo."""
    rng = np.random.default_rng(seed)
    medio = somar(ts)
    linhas = []
    for sim in range(n_sim + 1):
        n = inicial.reindex(SEGMENTOS, fill_value=0).astype(float)
        for k in range(1, passos + 1):
            t = medio if sim == 0 else ts[rng.integers(len(ts))]
            P = com_campanha(t.P, cen.uplift_pp)
            volta = P[ATIVOS].sum(axis=1)
            receita = float(n @ (t.receita_por_cliente * _fator_receita(t.P, P))) + t.receita_entrada
            alvo = pd.Series(list(cen.uplift_pp), dtype=object)
            custo = float(n.reindex(alvo).sum() * custo_contato) if len(alvo) else 0.0
            for s, d in cen.desconto.items():
                custo += n[s] * volta[s] * d * ticket.get(s, 0.0)
            n = n @ P + t.entrada
            linhas.append(
                {
                    "sim": sim,
                    "passo": k,
                    "meses": k * MESES,
                    "receita": receita,
                    "custo": custo,
                    "base_ativa": n[ATIVOS].sum(),
                    **n.to_dict(),
                }
            )
    return pd.DataFrame(linhas)


def _fator_receita(P0: pd.DataFrame, P1: pd.DataFrame) -> pd.Series:
    """Quanto a receita por cliente de cada segmento sobe com a campanha: na proporcao da chance de comprar no trimestre
    (quem compra no trimestre e quem vai para a base ativa). Sem campanha, 1."""
    a0, a1 = P0[ATIVOS].sum(axis=1), P1[ATIVOS].sum(axis=1)
    return (a1 / a0).where(a0 > 0, 1.0).reindex(SEGMENTOS).fillna(1.0)


def resumo(proj: pd.DataFrame, faixa: tuple[float, float] = (0.1, 0.9)) -> pd.DataFrame:
    """Por passo: central (sim 0) e faixa de 80% das simulacoes para base ativa e receita do trimestre."""
    c = proj[proj["sim"] == 0].set_index("meses")[["base_ativa", "receita", "custo"]]
    s = proj[proj["sim"] > 0].groupby("meses")[["base_ativa", "receita"]]
    lo, hi = s.quantile(faixa[0]), s.quantile(faixa[1])
    return c.join(lo.add_suffix("_p10")).join(hi.add_suffix("_p90"))


def backtest(
    compras: pd.DataFrame, segs: dict, trims: dict, origens: list[pd.Timestamp], passos: int = 2
) -> pd.DataFrame:
    """Projeta de cada origem passada so com trimestres que terminam ate ela e compara com o que aconteceu."""
    linhas = []
    for o in origens:
        ts = [t for q, t in trims.items() if q <= o]
        if not ts:
            continue
        inicial = segs[o].value_counts()
        proj = projetar(inicial, ts, Cenario("sem campanha", {}, {}), pd.Series(dtype=float), passos, n_sim=0)
        for _, r in proj.iterrows():
            q = (o + pd.DateOffset(months=int(r["meses"]))) + pd.offsets.MonthEnd(0)
            if q not in segs:
                continue
            ini_q = (q - pd.DateOffset(months=MESES)) + pd.offsets.MonthEnd(0)
            real_rec = compras[(compras["data"] > ini_q) & (compras["data"] <= q)]["valor"].sum()
            real_base = segs[q].isin(ATIVOS).sum()
            linhas.append(
                {
                    "origem": o,
                    "meses": int(r["meses"]),
                    "trimestres_de_treino": len(ts),
                    "base_ativa_prevista": r["base_ativa"],
                    "base_ativa_real": real_base,
                    "receita_prevista": r["receita"],
                    "receita_real": real_rec,
                }
            )
    b = pd.DataFrame(linhas)
    if b.empty:
        return b
    b["erro_base"] = b["base_ativa_prevista"] / b["base_ativa_real"] - 1
    b["erro_receita"] = b["receita_prevista"] / b["receita_real"] - 1
    return b


RITMOS = {"médio (todos os trimestres)": None, "recente (últimos 3 trimestres)": 3}


def tabela(
    inicial: pd.Series,
    trims: dict,
    ticket: pd.Series,
    margem: float = campanhas.P["margem"],
    n_sim: int = 500,
    seed: int = 0,
) -> pd.DataFrame:
    """Ritmo x cenario x meses: base ativa e receita do trimestre (central e faixa de 80%), custo e, contra o cenario sem
    campanha do mesmo ritmo, o acumulado de receita a mais, margem a mais, custo e resultado."""
    linhas = []
    for ritmo, ult in RITMOS.items():
        qs = sorted(trims)[-ult:] if ult else sorted(trims)
        ts = [trims[q] for q in qs]
        base = None
        for cen in cenarios():
            r = resumo(projetar(inicial, ts, cen, ticket, n_sim=n_sim, seed=seed))
            if base is None:
                base = r
            r["receita_a_mais"] = (r["receita"] - base["receita"]).cumsum()
            r["custo_acumulado"] = r["custo"].cumsum()
            r["margem_a_mais"] = r["receita_a_mais"] * margem
            r["resultado"] = r["margem_a_mais"] - r["custo_acumulado"]
            r["receita_acumulada"] = r["receita"].cumsum()
            r["base_ativa_a_mais"] = r["base_ativa"] - base["base_ativa"]
            linhas.append(r.reset_index().assign(ritmo=ritmo, cenario=cen.nome, trimestres_de_calibragem=len(ts)))
    return pd.concat(linhas, ignore_index=True)
