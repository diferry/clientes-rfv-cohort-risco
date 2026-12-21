"""Simulador de campanhas de retencao e recuperacao por segmento do RFV.

O que vem dos dados (calibrado na historia, em varias datas de posicao):
  chance natural = parte do publico que compra nos 90 dias seguintes sem campanha nenhuma;
  valor de uma volta, em duas pontas: piso = so a compra da volta (o ticket do publico); teto = receita em 12 meses
  de quem voltou menos a de quem nao voltou (parte dessa diferenca e perfil do cliente, nao efeito da volta).
O que e hipotese (config/negocio.toml, secao [campanha], e ajustavel no Power BI):
  uplift = pontos percentuais a mais de volta que a campanha traz; desconto (% do ticket), custo por contato, margem.

Conta da campanha, por cliente do publico (b = chance natural, u = uplift, V = valor de uma volta, m = margem,
c = custo do contato, D = desconto em R$ por compra):
  ganho = u x V x m          custo = c + D x (b + u)   <- quem compraria de qualquer jeito tambem usa o cupom
  uplift de equilibrio u* = (c + D x b) / (V x m - D); se V x m <= D, o cupom nunca se paga.
"""

import itertools

import numpy as np
import pandas as pd
from scipy.stats import norm

from . import rfv
from .config import CFG

HORIZONTE = 90
JANELA_VALOR = 365
P = CFG["campanha"]
OFERTAS = {
    "só contato": {"desconto": 0.0, "uplift": P["uplift_contato"]},
    "contato + cupom": {"desconto": P["desconto"], "uplift": P["uplift_cupom"]},
}
TIPO = {s: ("retenção" if s in rfv.ATIVOS else "recuperação") for s in rfv.SEGMENTOS}


def historia(compras: pd.DataFrame, posicoes: list[pd.Timestamp]) -> pd.DataFrame:
    """Uma linha por cliente x posicao: segmento, se voltou em 90 dias e a receita nos 12 meses seguintes."""
    linhas = []
    for p in posicoes:
        r = rfv.rfv(compras, p)[["cliente_id", "segmento", "ticket"]]
        fut = compras[(compras["data"] > p) & (compras["data"] <= p + pd.Timedelta(days=JANELA_VALOR))]
        volta = fut[fut["data"] <= p + pd.Timedelta(days=HORIZONTE)]["cliente_id"].unique()
        rec = fut.groupby("cliente_id")["valor"].agg(["sum", "size"])
        linhas.append(
            r.assign(
                posicao=p,
                volta=r["cliente_id"].isin(volta),
                receita_12m=r["cliente_id"].map(rec["sum"]).fillna(0.0),
                compras_12m=r["cliente_id"].map(rec["size"]).fillna(0).astype(int),
            )
        )
    return pd.concat(linhas, ignore_index=True)


def calibrar(h: pd.DataFrame) -> pd.DataFrame:
    """Por segmento: chance natural (media e faixa entre as posicoes), valor de uma volta e ticket."""
    por_pos = h.groupby(["segmento", "posicao"], observed=True)["volta"].mean().unstack()
    g = h.groupby("segmento", observed=True)
    out = pd.DataFrame(
        {
            "chance_natural": g["volta"].mean(),
            "chance_min": por_pos.min(axis=1),
            "chance_max": por_pos.max(axis=1),
            "observacoes": g.size(),
            "receita_quem_volta": h[h["volta"]].groupby("segmento", observed=True)["receita_12m"].mean(),
            "receita_quem_nao_volta": h[~h["volta"]].groupby("segmento", observed=True)["receita_12m"].mean(),
        }
    )
    # ticket do publico: valor medio das compras de quem voltou (o que o cupom desconta e o piso de uma volta)
    v = h[h["volta"]].groupby("segmento", observed=True)[["receita_12m", "compras_12m"]].sum()
    out["ticket"] = v["receita_12m"] / v["compras_12m"]
    out["valor_piso"] = out["ticket"]
    out["valor_teto"] = out["receita_quem_volta"] - out["receita_quem_nao_volta"]
    out.insert(0, "tipo", out.index.map(TIPO))
    return out.reindex([s for s in rfv.SEGMENTOS if s in out.index])


def simular(
    pub: pd.DataFrame,
    clientes: pd.Series,
    uplift_pp: float,
    desconto: float,
    valor: str = "piso",
    custo_contato: float = P["custo_contato"],
    margem: float = P["margem"],
) -> pd.DataFrame:
    """Resultado da campanha por segmento. `desconto` = fracao do ticket dada na compra; `valor` = piso ou teto."""
    s = pub.join(clientes.rename("clientes"), how="inner")
    s["valor_de_uma_volta"] = s[f"valor_{valor}"]
    u = np.minimum(uplift_pp / 100, 1 - s["chance_natural"])
    d = desconto * s["ticket"]
    s["voltas_naturais"] = s["clientes"] * s["chance_natural"]
    s["voltas_a_mais"] = s["clientes"] * u
    s["margem_a_mais"] = s["voltas_a_mais"] * s["valor_de_uma_volta"] * margem
    s["custo_contato"] = s["clientes"] * custo_contato
    s["custo_cupom"] = s["clientes"] * (s["chance_natural"] + u) * d
    s["custo_cupom_quem_ja_voltaria"] = s["voltas_naturais"] * d
    s["resultado"] = s["margem_a_mais"] - s["custo_contato"] - s["custo_cupom"]
    s["uplift_equilibrio_pp"] = equilibrio(s, desconto, valor, custo_contato, margem)
    return s


def equilibrio(
    pub: pd.DataFrame,
    desconto: float,
    valor: str = "piso",
    custo_contato: float = P["custo_contato"],
    margem: float = P["margem"],
) -> pd.Series:
    """Uplift (p.p.) a partir do qual a campanha se paga; NaN quando o cupom custa mais que a margem de uma volta."""
    d = desconto * pub["ticket"]
    den = pub[f"valor_{valor}"] * margem - d
    return (100 * (custo_contato + d * pub["chance_natural"]) / den).where(den > 0)


def tamanho_do_teste(
    base: float, uplift_pp: float, alfa: float = 0.05, poder: float = 0.8, controle: float = 0.5
) -> int:
    """Clientes no total (campanha + controle) para detectar `uplift_pp` sobre a chance `base` (teste bilateral).

    `controle` = parte do publico que fica sem campanha."""
    p1, p2 = base, min(base + uplift_pp / 100, 0.999)
    k = (1 - controle) / controle  # razao campanha / controle
    pbar = (p1 + k * p2) / (1 + k)
    za, zb = norm.ppf(1 - alfa / 2), norm.ppf(poder)
    n_ctrl = (za * np.sqrt(pbar * (1 - pbar) * (1 + 1 / k)) + zb * np.sqrt(p1 * (1 - p1) + p2 * (1 - p2) / k)) ** 2 / (
        p2 - p1
    ) ** 2
    return int(np.ceil(n_ctrl * (1 + k)))


def entradas_mensais(compras: pd.DataFrame, posicoes: list[pd.Timestamp]) -> pd.Series:
    """Clientes que entram em cada segmento por mes (media entre as posicoes): o fluxo que alimenta uma campanha continua."""
    h = rfv.historico(compras, posicoes).pivot(index="cliente_id", columns="posicao", values="segmento")
    cols = list(h.columns)
    ent = [h[b][h[b] != h[a]].value_counts() for a, b in itertools.pairwise(cols)]
    return pd.concat(ent, axis=1).fillna(0).mean(axis=1).reindex(rfv.SEGMENTOS).rename("entradas_por_mes")


def desenho_do_teste(
    pub: pd.DataFrame, fluxo: pd.Series, uplifts=(2.0, 5.0, 10.0), controle: float = 0.5
) -> pd.DataFrame:
    """Para cada segmento e uplift: clientes necessarios no teste e meses de fluxo para junta-los."""
    linhas = []
    for seg, b in pub["chance_natural"].items():
        for u in uplifts:
            n = tamanho_do_teste(b, u, controle=controle)
            linhas.append(
                {
                    "segmento": seg,
                    "uplift_pp": u,
                    "clientes_no_teste": n,
                    "meses_de_fluxo": n / fluxo.get(seg, np.nan) if fluxo.get(seg, 0) > 0 else np.nan,
                }
            )
    return pd.DataFrame(linhas)


def posicoes_calibracao(inicio: pd.Timestamp, posicao: pd.Timestamp, aquecimento_meses: int = 5) -> list[pd.Timestamp]:
    """Fins de mes com historia suficiente antes (RFV de 12 meses parcial) e 12 meses observaveis depois."""
    return list(
        pd.date_range(
            inicio + pd.offsets.MonthEnd(aquecimento_meses), posicao - pd.Timedelta(days=JANELA_VALOR), freq="ME"
        )
    )


UPLIFTS = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]
DESCONTOS = [0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30]
CUSTOS = [0, 0.05, 0.10, 0.15, 0.25, 0.50, 1.0, 2.0]
MARGENS = [0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.50, 0.60]


QUADRANTES = list(CFG["quadrantes"])  # ordem: alta F e alto T, alta F e baixo T, baixa F e alto T, baixa F e baixo T


def quadrantes(tab: pd.DataFrame) -> tuple[pd.DataFrame, float, float]:
    """Matriz de valor (estilo BCG): ativos com 2 ou mais dias com compra, frequencia x ticket, ponto medio na mediana.

    `tab` e a saida de rfv.rfv na data de posicao. Devolve os clientes com o quadrante e os dois pontos medios.
    """
    a = tab[tab["segmento"].isin(rfv.ATIVOS) & (tab["frequencia"] >= 2)].copy()
    mf, mt = float(a["frequencia"].median()), float(a["ticket"].median())
    alta_f, alto_t = a["frequencia"] >= mf, a["ticket"] >= mt
    a["quadrante"] = np.select([alta_f & alto_t, alta_f & ~alto_t, ~alta_f & alto_t], QUADRANTES[:3], QUADRANTES[3])
    return a, mf, mt
