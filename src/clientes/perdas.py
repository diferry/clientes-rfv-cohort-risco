"""Perdas e causas: de onde vem a perda esperada e o que a operacao tira do cliente.

Duas leituras diferentes, que nao se somam:
  1. Atribuicao (SHAP): a perda esperada de cada cliente da matriz de risco e repartida entre os motivos que elevam o
     risco dele, na proporcao do SHAP positivo de cada atributo com direcao de negocio. Diz o que o modelo enxerga
     (silencio, queda de frequencia...), nao o que causou.
  2. Causas testadas: para o que a empresa controla (atraso, cancelamento, pedido sem desconto), o efeito na volta em
     60 dias comparando o cliente com ele mesmo (operacao.efeito_fixo), e quanto isso custou em 12 meses.
"""

import numpy as np
import pandas as pd

from . import operacao
from .risco import ATRIBUTOS

# atributos do modelo de risco agrupados em causas de negocio (so os com direcao; os neutros nao viram causa)
CAUSAS = {
    "recencia": "Silêncio (dias sem comprar)",
    "atraso_relativo": "Silêncio (dias sem comprar)",
    "compras_90": "Queda de frequência",
    "tendencia": "Queda de frequência",
    "compras_365": "Pouca frequência no ano",
    "intervalo_medio": "Ritmo espaçado ou irregular",
    "regularidade": "Ritmo espaçado ou irregular",
    "pct_lentas": "Entrega lenta",
    "minutos_ultima": "Entrega lenta",
    "cancelados_90": "Cancelamento",
}
SEM_CAUSA = "Sem fator destacado"
OPERACIONAIS = ["Entrega lenta", "Cancelamento"]


def atribuir(r: pd.DataFrame) -> pd.DataFrame:
    """Uma linha por cliente x causa: parte da perda esperada atribuida a causa (SHAP positivo, so atributos com direcao)."""
    cols = {f"shap_{a}": c for a, c in CAUSAS.items() if ATRIBUTOS[a][2] != 0}
    sv = r[list(cols)].clip(lower=0)
    sv.columns = [cols[c] for c in sv.columns]
    sv = sv.T.groupby(level=0).sum().T  # soma por causa
    tot = sv.sum(axis=1)
    peso = sv.div(tot.where(tot > 0), axis=0)
    peso[SEM_CAUSA] = (tot <= 0).astype(float)
    peso = peso.fillna(0.0)
    longo = peso.mul(r["perda_esperada"].to_numpy(), axis=0).assign(cliente_id=r["cliente_id"].to_numpy())
    longo = longo.melt(id_vars="cliente_id", var_name="causa", value_name="perda_atribuida")
    return longo[longo["perda_atribuida"] > 0].reset_index(drop=True)


def causa_principal(atrib: pd.DataFrame) -> pd.Series:
    """A causa com a maior parte da perda de cada cliente."""
    i = atrib.groupby("cliente_id")["perda_atribuida"].idxmax()
    return atrib.loc[i].set_index("cliente_id")["causa"].rename("causa_principal")


def resumo_causas(atrib: pd.DataFrame) -> pd.DataFrame:
    g = atrib.groupby("causa").agg(perda_atribuida=("perda_atribuida", "sum"))
    g["pct_da_perda"] = g["perda_atribuida"] / g["perda_atribuida"].sum()
    g["clientes_com_causa_principal"] = causa_principal(atrib).value_counts().reindex(g.index).fillna(0).astype(int)
    g["operacional"] = g.index.isin(OPERACIONAIS)
    return g.sort_values("perda_atribuida", ascending=False)


def marcar_sem_desconto(ev: pd.DataFrame, pedidos: pd.DataFrame | None = None, minimo: float = 0.5) -> pd.DataFrame:
    """Marca pedidos validos sem desconto de clientes que costumam usar desconto (>= `minimo` dos pedidos anteriores).

    Fora desse publico, ou no primeiro pedido, fica vazio (nao entra no teste)."""
    e = ev if "desconto" in ev else ev.merge(pedidos[["pedido_id", "desconto"]], on="pedido_id", how="left")
    e = e.sort_values(["cliente_id", "data", "pedido_id"]).copy()
    com = (e["desconto"] > 0).astype(float)
    anteriores = e.groupby("cliente_id").cumcount()
    taxa_antes = (com.groupby(e["cliente_id"]).cumsum() - com) / anteriores.replace(0, np.nan)
    usuario = taxa_antes >= minimo
    e["sem_desconto"] = (e["desconto"] <= 0).where(usuario & ~e["cancelado"])
    return e if "desconto" in ev else e.drop(columns="desconto")


def testar(ev: pd.DataFrame, posicao: pd.Timestamp, ticket: float, n_boot: int = 500) -> pd.DataFrame:
    """Efeito dentro do cliente de cada causa operacional e o custo dela nos 12 meses observaveis.

    voltas perdidas = pedidos com a causa nos 12 meses x efeito (so quando o intervalo de 90% exclui o zero);
    receita perdida = voltas x ticket medio (piso: nao conta as compras que viriam depois da volta)."""
    ult = ev[ev["data"] > posicao - pd.Timedelta(days=365)]
    linhas = []
    for nome, col in [
        ("Entrega acima de 75 min", "lento"),
        ("Pedido cancelado", "cancelado"),
        ("Pedido sem desconto (cliente que usa desconto)", "sem_desconto"),
    ]:
        ef = operacao.efeito_fixo(ev, col, n_boot=n_boot)
        expostos = int((ult[col] == True).sum())
        significativo = ef["ic 95%"] < 0 or ef["ic 5%"] > 0
        voltas = -expostos * ef["efeito dentro do cliente (p.p.)"] / 100 if significativo else 0.0
        linhas.append(
            {
                "causa": nome,
                "diferenca_bruta": ef["diferença bruta (p.p.)"],
                "efeito_dentro": ef["efeito dentro do cliente (p.p.)"],
                "ic_5": ef["ic 5%"],
                "ic_95": ef["ic 95%"],
                "significativo": significativo,
                "pedidos_12m": expostos,
                "voltas_perdidas_12m": voltas,
                "receita_perdida_12m": voltas * ticket,
            }
        )
    return pd.DataFrame(linhas)


def ultima_experiencia(ev: pd.DataFrame) -> pd.DataFrame:
    """Ultimo pedido de cada cliente recorrente antes de cada desfecho: quem nao voltou em 60 dias x quem voltou.

    Compara a proporcao de ultimos pedidos com atraso, cancelamento e sem desconto (bruto: mistura perfil e efeito)."""
    e = ev[ev["n_compra"] >= 2].copy()
    e["desfecho"] = np.where(e["volta"], "voltou em 60 dias", "não voltou")
    cols = {
        "lento": "entrega acima de 75 min",
        "cancelado": "cancelado",
        "sem_desconto": "sem desconto (usuário de desconto)",
    }
    out = {}
    for c, nome in cols.items():
        x = e[e[c].notna()]
        out[nome] = x.groupby("desfecho")[c].apply(lambda s: s.astype(float).mean())
    return pd.DataFrame(out).T
