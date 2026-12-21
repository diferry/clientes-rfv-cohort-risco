"""Risco de abandono por cliente, o motivo e o valor em jogo.

Populacao: clientes ativos na data de posicao (compraram nos ultimos 90 dias, ou seja, na base ativa do RFV).
Rotulo: abandono = nenhuma compra valida nos 90 dias seguintes (o cliente vira "Inativo").
Atributos: so o que se sabe na data de posicao (ritmo, tendencia, valor, desconto, entrega e cancelamento).
Validacao temporal: treino em posicoes antigas (cujo rotulo fecha antes da posicao de teste) e teste na posicao
seguinte, como seria em producao.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier

HORIZONTE = 90
ATIVO_DIAS = 90

# nome: (descricao, texto do motivo, direcao de negocio). A direcao vira restricao monotonica do modelo (+1: quanto
# maior, maior o risco; -1: quanto maior, menor o risco; 0: livre) e so atributos com direcao viram motivo.
ATRIBUTOS = {
    "recencia": ("dias desde a última compra", "{:.0f} dias sem comprar", 1),
    "atraso_relativo": ("recência / intervalo habitual", "silêncio de {:.1f}× o intervalo habitual", 1),
    "intervalo_medio": ("dias entre compras (média, 12 meses)", "compra só a cada {:.0f} dias", 1),
    "regularidade": ("variação dos intervalos (CV)", "ritmo irregular (CV de {:.1f})", 1),
    "compras_90": ("dias com compra nos últimos 90 dias", "só {:.0f} compra(s) nos últimos 90 dias", -1),
    "tendencia": ("compras nos últimos 90 dias - 90 anteriores", "ritmo caiu ({:+.0f} compras no trimestre)", -1),
    "compras_365": ("dias com compra em 12 meses", "só {:.0f} compras em 12 meses", -1),
    "antiguidade": ("dias desde a primeira compra", "cliente há {:.0f} dias", 0),
    "ticket_medio": ("ticket médio em 12 meses", "ticket médio de R$ {:.0f}", 0),
    "pct_com_desconto": ("% das compras com desconto (12 meses)", "{:.0%} das compras com desconto", 0),
    "entrou_com_desconto": ("primeira compra com desconto", "entrou com cupom", 0),
    "pct_lentas": ("% das entregas acima de 75 min (12 meses)", "{:.0%} das entregas acima de 75 min", 1),
    "minutos_ultima": ("minutos da última entrega", "última entrega em {:.0f} min", 1),
    "cancelados_90": ("pedidos cancelados nos últimos 90 dias", "{:.0f} pedido(s) cancelado(s) no trimestre", 1),
    "pct_fim_de_semana": ("% das compras de sexta a domingo", "{:.0%} das compras no fim de semana", 0),
    "lojas": ("lojas diferentes em 12 meses", "comprou em {:.0f} loja(s)", 0),
}


def atributos(pedidos: pd.DataFrame, status: pd.DataFrame, posicao: pd.Timestamp) -> pd.DataFrame:
    """Uma linha por cliente ativo na posicao, com os atributos de ATRIBUTOS."""
    p = pedidos[pedidos["cliente_id"].notna() & (pedidos["data"] <= posicao)].copy()
    p["cliente_id"] = p["cliente_id"].astype("int64")
    v = p[~p["cancelado"]]
    ultima = v.groupby("cliente_id")["data"].max()
    ativos = ultima[(posicao - ultima).dt.days <= ATIVO_DIAS].index
    v = v[v["cliente_id"].isin(ativos)]
    a = pd.DataFrame(index=pd.Index(ativos, name="cliente_id"))
    a["recencia"] = (posicao - ultima.reindex(ativos)).dt.days
    a["antiguidade"] = (posicao - v.groupby("cliente_id")["data"].min()).dt.days

    d365 = v[v["data"] > posicao - pd.Timedelta(days=365)]
    dias = d365[["cliente_id", "data"]].drop_duplicates().sort_values(["cliente_id", "data"])
    gaps = dias.groupby("cliente_id")["data"].diff().dt.days
    g = gaps.groupby(dias["cliente_id"])
    a["intervalo_medio"] = g.mean()
    a["regularidade"] = g.std() / g.mean()
    a["atraso_relativo"] = a["recencia"] / a["intervalo_medio"]
    idade = (posicao - dias["data"]).dt.days
    a["compras_365"] = dias.groupby("cliente_id").size()
    a["compras_90"] = (idade < 90).groupby(dias["cliente_id"]).sum()
    a["tendencia"] = a["compras_90"] - ((idade >= 90) & (idade < 180)).groupby(dias["cliente_id"]).sum()
    a["ticket_medio"] = d365.groupby("cliente_id")["valor"].mean()
    a["pct_com_desconto"] = (d365["desconto"] > 0).groupby(d365["cliente_id"]).mean()
    a["pct_fim_de_semana"] = (d365["data"].dt.dayofweek >= 4).groupby(d365["cliente_id"]).mean()
    a["lojas"] = d365.groupby("cliente_id")["loja_id"].nunique()
    prim = v.sort_values(["data", "pedido_id"]).groupby("cliente_id").first()
    a["entrou_com_desconto"] = (prim["desconto"] > 0).astype(float)

    e = d365.merge(status[["pedido_id", "situacao", "seg_total"]], on="pedido_id")
    e = e[(e["situacao"] == "Entregue") & (e["seg_total"] / 60).between(5, 180)]
    e["min"] = e["seg_total"] / 60
    a["pct_lentas"] = (e["min"] > 75).groupby(e["cliente_id"]).mean()
    a["minutos_ultima"] = e.sort_values(["data", "pedido_id"]).groupby("cliente_id")["min"].last()

    canc = p[p["cancelado"] & (p["data"] > posicao - pd.Timedelta(days=90))]
    a["cancelados_90"] = canc.groupby("cliente_id").size().reindex(a.index).fillna(0)
    for col in ["compras_365", "compras_90", "tendencia", "lojas"]:
        a[col] = a[col].fillna(0)
    a["posicao"] = posicao
    return a[[*ATRIBUTOS, "posicao"]].reset_index()


def rotulo(pedidos: pd.DataFrame, clientes: pd.Series, posicao: pd.Timestamp, horizonte: int = HORIZONTE) -> pd.Series:
    """1 = nenhuma compra valida em (posicao, posicao + horizonte]."""
    v = pedidos[~pedidos["cancelado"] & pedidos["cliente_id"].notna()]
    janela = v[(v["data"] > posicao) & (v["data"] <= posicao + pd.Timedelta(days=horizonte))]
    return (~clientes.isin(janela["cliente_id"].astype("int64"))).astype(int)


def base(pedidos: pd.DataFrame, status: pd.DataFrame, posicoes: list[pd.Timestamp]) -> pd.DataFrame:
    """Atributos + rotulo em varias posicoes (todas com o horizonte completo)."""
    partes = []
    for s in posicoes:
        a = atributos(pedidos, status, s)
        a["abandono"] = rotulo(pedidos, a["cliente_id"], s).to_numpy()
        partes.append(a)
    return pd.concat(partes, ignore_index=True)


def posicoes_mensais(ini: pd.Timestamp, ultima: pd.Timestamp, historia_meses: int = 12) -> list[pd.Timestamp]:
    """Fins de mes de (ini + historia_meses) ate `ultima`."""
    return list(pd.date_range(ini + pd.DateOffset(months=historia_meses), ultima, freq="ME"))


def modelo() -> HistGradientBoostingClassifier:
    return HistGradientBoostingClassifier(
        learning_rate=0.05,
        max_iter=300,
        max_leaf_nodes=15,
        min_samples_leaf=40,
        l2_regularization=1.0,
        monotonic_cst=[d for _, _, d in ATRIBUTOS.values()],
        random_state=0,
    )


def treinar(b: pd.DataFrame) -> HistGradientBoostingClassifier:
    return modelo().fit(b[list(ATRIBUTOS)], b["abandono"])


SEM_VALOR = {
    "intervalo_medio": "uma compra só em 12 meses",
    "regularidade": "poucas compras para ter ritmo",
    "atraso_relativo": "uma compra só em 12 meses",
    "pct_lentas": "sem registro de entrega",
    "minutos_ultima": "sem registro de entrega",
}


def _texto(nome: str, valor) -> str:
    if pd.isna(valor):
        return SEM_VALOR.get(nome, ATRIBUTOS[nome][0])
    fmt = ATRIBUTOS[nome][1]
    t = fmt.format(valor) if "{" in fmt else fmt
    for sing in ("compra", "pedido", "cancelado", "loja"):  # plural de acordo com o valor
        t = t.replace(f"{sing}(s)", sing if valor == 1 else f"{sing}s")
    return t.replace(".", ",") if ":.1f" in fmt else t


def motivos(shap_vals: np.ndarray, x: pd.DataFrame, n: int = 2) -> list[str]:
    """Os n atributos com direcao de negocio que mais elevam o risco de cada cliente, em texto."""
    nomes = list(ATRIBUTOS)
    out = []
    for i in range(len(x)):
        cand = [j for j in np.argsort(-shap_vals[i]) if shap_vals[i, j] > 0 and ATRIBUTOS[nomes[j]][2] != 0]
        textos = [_texto(nomes[j], x.iloc[i, j]) for j in cand[:n]]
        out.append("; ".join(textos) if textos else "sem fator de risco destacado")
    return out


def recorrentes(d: pd.DataFrame, minimo: int = 2) -> pd.DataFrame:
    """Clientes com pelo menos `minimo` dias de compra em 12 meses (quem comprou uma vez fica com a regua de 2a compra)."""
    return d[d["compras_365"] >= minimo]


FAIXAS_RISCO = [0, 0.2, 0.4, 0.6, 0.8, 1.0]
ROTULOS_RISCO = ["muito baixo", "baixo", "médio", "alto", "muito alto"]
ROTULOS_VALOR = ["muito baixo", "baixo", "médio", "alto", "muito alto"]


def acao(risco: float, quintil_valor: int) -> str:
    """Regra de negocio da matriz: o custo da acao acompanha o valor do cliente; a urgencia, o risco."""
    alto_valor = quintil_valor >= 4
    if risco >= 0.6:
        if alto_valor:
            return "1 · contato pessoal e oferta sob medida"
        return "2 · régua automática com benefício" if quintil_valor >= 2 else "4 · lembrete automático, sem custo"
    if risco >= 0.4:
        return "3 · acompanhar de perto a próxima compra" if alto_valor else "4 · lembrete automático, sem custo"
    return "5 · manter: relacionamento sem cupom" if alto_valor else "6 · sem ação"


def matriz(r: pd.DataFrame) -> pd.DataFrame:
    """r com p_abandono e valor_em_jogo por cliente: faixas de risco, quintis de valor, perda esperada e acao.

    valor_em_jogo = gasto esperado em 12 meses se o cliente continuar ativo (CLV / P(ativo)); perda esperada =
    p_abandono x valor_em_jogo. Usar o CLV direto contaria o risco duas vezes, porque ele ja desconta o abandono."""
    r = r.copy()
    r["faixa_risco"] = pd.cut(r["p_abandono"], FAIXAS_RISCO, labels=ROTULOS_RISCO, include_lowest=True)
    q = np.ceil(r["valor_em_jogo"].rank(method="first") / len(r) * 5).astype(int)
    r["quintil_valor"] = q
    r["faixa_valor"] = pd.Categorical(q.map(dict(enumerate(ROTULOS_VALOR, 1))), categories=ROTULOS_VALOR, ordered=True)
    r["perda_esperada"] = r["p_abandono"] * r["valor_em_jogo"]
    r["acao"] = [acao(p, k) for p, k in zip(r["p_abandono"], r["quintil_valor"], strict=True)]
    return r


def pontuar_atual(
    pedidos: pd.DataFrame,
    status: pd.DataFrame,
    compras: pd.DataFrame,
    ini: pd.Timestamp,
    posicao: pd.Timestamp,
    pontuacao_clv: pd.DataFrame,
) -> pd.DataFrame:
    """Risco dos clientes recorrentes ativos na posicao: modelo treinado com todas as posicoes de rotulo fechado,
    media com o MBG/NBD (p_sem_compra de `pontuacao_clv`), motivos por SHAP e a matriz risco x valor em jogo."""
    import shap

    ped = pedidos[pedidos["data"] <= posicao]
    ps = posicoes_mensais(ini, posicao - pd.Timedelta(days=HORIZONTE))
    m = treinar(recorrentes(base(ped, status, ps)))
    atual = recorrentes(atributos(ped, status, posicao)).reset_index(drop=True)
    atual = atual.merge(pontuacao_clv[["cliente_id", "p_sem_compra", "p_ativo", "clv"]], on="cliente_id", how="left")
    atual["p_boosting"] = m.predict_proba(atual[list(ATRIBUTOS)])[:, 1]
    atual["p_abandono"] = (atual["p_boosting"] + atual["p_sem_compra"]) / 2
    sv = shap.TreeExplainer(m).shap_values(atual[list(ATRIBUTOS)])
    atual["motivos"] = motivos(sv, atual[list(ATRIBUTOS)])
    atual = atual.join(pd.DataFrame(sv, columns=[f"shap_{n}" for n in ATRIBUTOS]))
    atual["valor_em_jogo"] = atual["clv"] / atual["p_ativo"]
    return matriz(atual)
