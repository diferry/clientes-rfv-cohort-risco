"""Home do modelo: pagina HTML (visual HTML Content em tela cheia) gerada do TMDL.

Secoes: resumo, o que o modelo entrega (uma analise por cartao, com a conferencia Python x DAX), perguntas que o
modelo responde (com a medida usada), o que ele nao responde, armadilhas, tabelas, medidas por pasta e relacionamentos.

O HTML vai em TRECHOS (<= LIM caracteres, cada um com o proprio <style>) numa tabela calculada oculta
'Dicionário do Modelo'[Ordem, Trecho]; o visual usa Ordem como granularidade (limite do visual: 32.766 caracteres por
valor). A medida troca [[POSICAO]], [[PERIODO]], [[PEDIDOS]] e [[CLIENTES]] por DAX na hora.

uso: py -3.13 -X utf8 tools/glossario.py            (simula: grava so tools/glossario_preview.html)
     py -3.13 -X utf8 tools/glossario.py --apply    (grava TMDL e relatorio; Power BI Desktop FECHADO)
Regere depois de QUALQUER mudanca de descricao, nome, medida ou dos textos abaixo (o gerador do PBIP recria o PBIP sem a Home).
"""

import html
import json
import os
import re
import sys
import uuid

sys.stdout.reconfigure(encoding="utf-8")
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
PBI = os.path.join(RAIZ, "powerbi")
sys.path.insert(0, AQUI)
import tmdl_lib as T

APLICA = "--apply" in sys.argv
D = T.model_dir(PBI)
REP = [os.path.join(PBI, d) for d in os.listdir(PBI) if d.endswith(".Report")][0]
NS = uuid.uuid5(uuid.NAMESPACE_URL, "clientes-rfv-cohort-risco-home")
TAB = "Dicionário do Modelo"
MED = "HTML Dicionário do Modelo"
HTMLC = "htmlContent443BE3AD55E043BF878BED274D3A6855"
PAGINA = "p00home000"
VISUAL = "p00homev01"
TOPO = 64  # faixa das abas no alto da Home
LIM = 30000

# paleta DiFerry, a mesma das telas HTML (fundo escuro, acento azul claro)
COR = dict(
    fundo="#040B14",
    painel="#0B1A2B",
    painel2="#10253B",
    linha="#1C3350",
    destaque="#8AD4FF",
    ouro="#FBBF24",
    texto="#C5D2E0",
    suave="#7F93A8",
    forte="#EAF4FF",
    ok="#4ADE80",
    aviso="#F87171",
)

# ---------------------------------------------------------------- textos (revisar antes de regerar)
RESUMO = (
    "Análise de clientes de uma rede de food service com quatro lojas (Churras Brasa, nome fictício): RFV, cohort, "
    "CLV, matriz de risco de abandono, efeito do desconto na entrada e da entrega lenta. A base é real e mascarada "
    "(nomes e CPFs fictícios, datas deslocadas, valores multiplicados por um fator fixo). O Python calcula o que é "
    "estatístico (CLV, risco, motivos, efeitos ajustados) e grava em parquet; o DAX calcula o que muda com o filtro "
    "(RFV na data escolhida, cohort, recortes por loja e período)."
)

ENTREGA = [
    dict(
        tema="DAX",
        nome="RFV",
        fato="fPedido + dGradeRFV + dCorteRFV",
        grao="1 cliente na data de posição",
        entrega="Segmento de cada cliente no último dia do período filtrado: recência e frequência em notas de 1 a 5, "
        "com cortes do ciclo do negócio (dCorteRFV, vindos de config/negocio.toml) e segmento pela grade dGradeRFV. "
        "Fora da base ativa: Recuperáveis (91 a 180 dias, ainda voltam 13% das vezes) e Inativos.",
        conf="30/11/2023: Campeões 41, Leais 83, Fiéis em potencial 139, Em risco 140, Perdidos 598, Recuperáveis 1.369, Inativos 4.579; "
        "1.245 ativos. Python (notebook 02) = DAX.",
    ),
    dict(
        tema="DAX",
        nome="Cohort",
        fato="fPedido + dCliente[Safra]",
        grao="safra × meses desde a safra",
        entrega="Clientes de cada safra (mês da primeira compra) que compraram k meses depois, e a retenção em % do M0. "
        "Clientes antigos (aquecimento da base) ficam fora.",
        conf="Safra jan/22: M0 312, M1 54, M2 39, M3 28. Python (notebook 03) = DAX.",
    ),
    dict(
        tema="Python",
        nome="CLV",
        fato="dCliente",
        grao="1 cliente",
        entrega="Probabilidade de estar ativo e valor esperado em 12 meses (MBG/NBD + Gamma-Gamma, pymc-marketing), "
        "validados em 26 semanas fora da amostra (erro de −11% no total de compras).",
        conf="CLV total de R$ 282.958 (escala mascarada). Parquet = modelo.",
    ),
    dict(
        tema="Python",
        nome="Matriz de risco",
        fato="fRiscoCliente",
        grao="1 cliente recorrente ativo",
        entrega="Probabilidade de abandono em 90 dias (média do MBG/NBD com gradient boosting monotônico, AUC de 0,73 a 0,79), "
        "motivo por SHAP, valor em jogo, perda esperada e ação pela regra risco × valor.",
        conf="746 clientes e R$ 69.250 de perda esperada em 30/11/2023. Notebook 09 = modelo.",
    ),
    dict(
        tema="Python",
        nome="Desconto na entrada",
        fato="fComparacaoCupom + dCliente",
        grao="1 resultado / 1 cliente",
        entrega="Com e sem cupom na primeira compra, em 12 meses: brutos e ajustados por IPW (regressão logística), com intervalo "
        "de 90% por bootstrap.",
        conf="Receita em 12 meses: −R$ 48,17 por cliente para quem entra com cupom (IC de −R$ 77,30 a −R$ 24,23).",
    ),
    dict(
        tema="Python",
        nome="Operação e abandono",
        fato="fEfeitoEntrega + fPedido",
        grao="1 faixa de entrega / 1 pedido",
        entrega="Efeito do tempo de entrega na volta em 60 dias comparando o cliente com ele mesmo (efeito fixo), ao lado do bruto, "
        "que engana (paradoxo de Simpson).",
        conf="Acima de 75 min: −3,2 p.p. dentro do cliente (IC de −4,9 a −1,8), contra +2,3 p.p. no bruto.",
    ),
    dict(
        tema="Python",
        nome="Novos clientes",
        fato="dCliente + fJanelaPositivacao + fPermanencia",
        grao="1 cliente de safra / 1 dia desde a 1ª compra",
        entrega="Positivação (segunda compra em 90 dias), janela de ativação e permanência no primeiro ano (Kaplan-Meier, lifelines). "
        "A primeira compra não prevê quem volta (AUC 0,51); a chance é dada pelo tempo de silêncio.",
        conf="28% positivam em 90 dias; chance cai para 20% com 7 dias sem voltar e 11% com 30; 434 na janela, 40 positivações esperadas. "
        "Notebook 10 = modelo.",
    ),
    dict(
        tema="Python",
        nome="Perdas e causas",
        fato="fCausaPerda + fCausaTestada + fRiscoCliente[Causa principal]",
        grao="1 causa / 1 causa testada / 1 cliente",
        entrega="Perda esperada repartida entre motivos pelo SHAP do modelo de risco, e as causas que a empresa controla (entrega lenta, "
        "cancelamento, pedido sem desconto) testadas comparando o cliente com ele mesmo.",
        conf="Perda de R$ 69.250: queda de frequência 29%, silêncio 28%, pouca frequência 16%, ritmo 13%, entrega lenta 13%. "
        "Só a entrega lenta tem efeito confirmado: 43 voltas e R$ 1.690 em 12 meses. Notebook 11 = modelo.",
    ),
    dict(
        tema="Python + DAX",
        nome="Simulador de campanhas",
        fato="fPublicoCampanha + fTesteCampanha + parâmetros (dUplift, dDesconto, dCustoContato, dMargem, dValorVolta)",
        grao="1 segmento do RFV / 1 segmento × uplift",
        entrega="Resultado de uma campanha de retenção ou recuperação por público: chance natural de voltar, ticket e valor de uma volta "
        "calibrados na história; uplift, desconto, custo e margem escolhidos na página. Mostra o uplift que a campanha precisa "
        "trazer para se pagar e quanto tempo de fluxo um teste com controle exige.",
        conf="Com as hipóteses padrão (5 p.p., cupom de 15%, R$ 0,15 por contato, margem de 30%, valor piso), o cupom dá resultado negativo em "
        "todos os públicos; só contato se paga com cerca de 1,3 p.p. Notebook 12 = DAX.",
    ),
    dict(
        tema="Python",
        nome="Previsão da carteira",
        fato="fPrevisaoCarteira + fBacktestCarteira",
        grao="1 ritmo × cenário × horizonte / 1 previsão passada × horizonte",
        entrega="Base ativa e receita identificadas em 3 a 12 meses pela cadeia de Markov trimestral entre segmentos, com entrada de "
        "novos, em dois ritmos de calibragem e três cenários de campanha, com faixa de 80% e backtest das previsões passadas.",
        conf="Hoje: 1.245 ativos. Ritmo médio, sem campanha: 1.822 em 12 meses (faixa de 1.464 a 2.192); ritmo recente: 1.439. "
        "Backtest: ~15 a 20% de erro em 3 meses, sem ganhar do ingênuo. Notebook 13 = modelo.",
    ),
]

PERGUNTAS = [
    (
        "Previsão",
        "Quantos clientes ativos teremos em 12 meses sem fazer nada?",
        "[Previsão Base ativa em 12 meses sem campanha] com o ritmo escolhido; faixa em [Previsão Base ativa (p10)] e [(p90)]",
    ),
    (
        "Previsão",
        "Quanto uma campanha contínua deixa de resultado em um ano?",
        "[Previsão Resultado em 12 meses: contato] e [Previsão Resultado em 12 meses: contato + cupom]",
    ),
    (
        "Previsão",
        "Dá para confiar no nível previsto?",
        "fBacktestCarteira: [Erro na base ativa] e [Erro na receita] por data da previsão",
    ),
    (
        "RFV",
        "Quantos clientes ativos havia em junho de 2023, e quantos eram Campeões?",
        "[RFV Clientes ativos] por dSegmento, filtro dCalendario[Ano-mês] = jun/23",
    ),
    ("RFV", "Que parte do valor dos últimos 12 meses vem de Campeões e Leais?", "[RFV % do valor] por dSegmento"),
    (
        "RFV",
        "Que cortes o RFV usa, e como mudar para outro negócio?",
        "dCorteRFV e dParametroRFV; mude config/negocio.toml e rode o pipeline (notebook 02 mostra como escolher)",
    ),
    ("RFV", "Quantos clientes ainda dá para recuperar?", "[RFV Clientes] com dSegmento[Segmento] = Recuperáveis"),
    ("RFV", "Qual o segmento de um cliente na data de posição?", "[RFV Segmento do cliente] com dCliente[Nome]"),
    ("Novos", "Que parte dos clientes novos faz a segunda compra?", "[Novos % positivação em 90 dias]"),
    (
        "Novos",
        "Até quando vale lembrar o cliente novo?",
        "[Novos Chance se não voltou] por fJanelaPositivacao[Dias desde a primeira compra]",
    ),
    (
        "Novos",
        "Quem está na janela da segunda compra agora?",
        "dCliente[Nome], [Chance de positivar] com dCliente[Status da positivação] = na janela",
    ),
    (
        "Novos",
        "Quem entra sem cupom fica mais tempo?",
        "[Permanência Ainda na base ativa] e fPermanenciaResumo com Recorte = desconto na entrada",
    ),
    (
        "Cohort",
        "Quantos clientes da safra de março de 2023 voltaram no mês seguinte?",
        "[Cohort Clientes ativos] e [Cohort Retenção] por dCliente[Safra] e dMesesDesdeSafra",
    ),
    ("Cohort", "A retenção muda conforme a loja de entrada?", "[Cohort Retenção] por dCliente[Loja de entrada]"),
    ("CLV", "Quanto a base deve gastar nos próximos 12 meses?", "[CLV 12 meses]"),
    (
        "Risco",
        "Quem devo contatar primeiro para não perder, e por quê?",
        "fRiscoCliente[Perda esperada] (maior primeiro), [Motivos], [Ação]",
    ),
    (
        "Risco",
        "Quanto da perda esperada está em clientes de valor alto e risco baixo?",
        "[Risco % da perda] por fRiscoCliente[Faixa de risco] e [Faixa de valor]",
    ),
    ("Perdas", "De onde vem a perda esperada?", "[Perdas Perda atribuída] por fCausaPerda[Causa]"),
    (
        "Perdas",
        "Quanto a operação tira de receita por ano?",
        "[Perdas Receita perdida pela operação (12 meses)] e fCausaTestada",
    ),
    (
        "Perdas",
        "Tirar o desconto de quem está acostumado faz o cliente sumir?",
        "fCausaTestada com Causa = pedido sem desconto: [Efeito dentro do cliente (p.p.)] e [Conclusão]",
    ),
    (
        "Campanhas",
        "Uma campanha com cupom para os Recuperáveis se paga?",
        "[Campanha Resultado] e [Campanha Uplift de equilíbrio (p.p.)] com fPublicoCampanha[Segmento] = Recuperáveis e o desconto escolhido em dDesconto",
    ),
    (
        "Campanhas",
        "Quanto do cupom vai para quem voltaria de qualquer jeito?",
        "[Campanha Cupom para quem já voltaria]",
    ),
    (
        "Campanhas",
        "Quanto tempo leva para medir uma campanha com grupo de controle?",
        "[Campanha Meses de fluxo para o teste] por fTesteCampanha[Segmento] e [Uplift a detectar]",
    ),
    (
        "Cupom",
        "Quem entra com cupom gasta menos depois?",
        "fComparacaoCupom[Diferença ajustada]; bruto: [Cupom Receita 12 meses por cliente] por dCliente[Entrou com desconto]",
    ),
    (
        "Entrega",
        "Que loja mais atrasa no fim de semana?",
        "[Entrega % acima de 75 min] por dLoja e dCalendario[Período da semana]",
    ),
    (
        "Entrega",
        "Entrega lenta faz o cliente sumir?",
        "[Entrega Efeito na volta (p.p.)] por fEfeitoEntrega[Faixa de entrega]",
    ),
    (
        "Migração",
        "Para onde vão os Campeões no trimestre seguinte?",
        "[Migração % da origem] com fMigracaoSegmento[Segmento de origem] = Campeões",
    ),
    (
        "Vendas",
        "Qual o faturamento e o ticket por loja e canal?",
        "[Faturamento], [Ticket médio] por dLoja e fPedido[Canal]",
    ),
]

NAO_RESPONDE = [
    "Valores em reais verdadeiros: a máscara multiplica os valores por um fator fixo. Proporções, comparações e rankings valem; o R$ absoluto, não.",
    "Clientes de pedidos sem identificação: só 20% dos pedidos identificam o cliente (iFood 80%, site 6%, salão e ficha 0). Toda análise de cliente vale para esse recorte.",
    "Canal de aquisição: 99% dos clientes identificados entram pelo iFood, então não há base para comparar canais de entrada.",
    "Custo e margem de produto: a base traz os itens vendidos (produto e categoria), mas não custo, ficha técnica nem margem; a margem do simulador é hipótese do config.",
    "Risco, CLV e efeitos em outra data: são calculados pelo Python na data de posição (30/11/2023). Para outra data, rode o exportador com outra posição.",
    "Cidade, bairro ou geografia: fora da base por anonimização.",
]

ARMADILHAS = [
    (
        "O RFV muda com o filtro de data",
        "A data de posição é o último dia do período filtrado. Sem filtro, é 30/11/2023. Escolha um mês para ver o RFV no fim dele (com vários meses, vale o último).",
    ),
    ("Valores mascarados", "R$ = valor real × fator fixo, com ruído pequeno por pedido. Compare proporções."),
    (
        "Bruto x ajustado",
        "No desconto e na entrega, o número bruto mistura perfil de cliente com efeito. Use o ajustado (fComparacaoCupom, fEfeitoEntrega).",
    ),
    (
        "A perda esperada é um piso",
        "Os modelos de risco ficam cerca de 10 p.p. abaixo do abandono real na validação: servem para ordenar; o R$ é conservador.",
    ),
    (
        "Matriz de risco só com recorrentes",
        "fRiscoCliente tem só clientes com 2 ou mais compras em 12 meses e compra nos últimos 90 dias. Quem comprou uma vez fica com a régua de segunda compra.",
    ),
    (
        "Cortes por negócio, não por quintil",
        "As notas seguem o ciclo de compra do negócio (dCorteRFV). Mudar os cortes no Power BI exige mudar config/negocio.toml e regerar: a mesma régua vale para o Python e para o DAX.",
    ),
    (
        "Chance de positivar não é perfil",
        "A chance de cada cliente na janela vem só do tempo de silêncio: a primeira compra não separa quem volta. Clientes com o mesmo número de dias têm a mesma chance.",
    ),
    (
        "Atribuição não é causa",
        "fCausaPerda diz o que pesou na nota de risco (SHAP), não o que fez o cliente sair. Só fCausaTestada mede efeito, comparando o cliente com ele mesmo.",
    ),
    (
        "O simulador mistura dado e hipótese",
        "Chance natural, ticket e valor da volta vêm da história. Uplift, desconto, custo por contato e margem são hipóteses (a base não tem campanhas nem custos): valem como cenário até um teste com grupo de controle medir o uplift real.",
    ),
    (
        "A previsão é da carteira identificada",
        "Só 14% dos pedidos identificam o cliente no fim da base, contra 27% no início (o iFood caiu de 91% para 73% e cresceram canais sem identificação). A base ativa identificada encolhe em parte por captura. Use a diferença entre cenários, não o nível.",
    ),
    (
        "Campanha na previsão vale como cliente natural",
        "Na cadeia de Markov, quem volta pela campanha se comporta como quem voltou sozinho (perto do teto do simulador). Se o cliente do cupom compra só uma vez, o ganho do cupom some: é isso que o teste com controle precisa medir.",
    ),
    (
        "Valor da volta: piso ou teto",
        "Piso conta só a compra da volta; teto conta 12 meses de quem volta, que inclui o perfil de quem já ia voltar. A decisão boa é a que se sustenta no piso.",
    ),
    (
        "Tabelas de eixo não filtram as outras",
        "dSegmento, dMesesDesdeSafra, fJanelaPositivacao, fPermanencia, fCausaPerda, fCausaTestada e as tabelas do simulador e da previsão são tabelas soltas lidos pelas medidas de RFV, Cohort e Novos clientes. Use as medidas da pasta de cada uma com elas.",
    ),
]

CSS = (
    "<style>*{box-sizing:border-box;margin:0;padding:0}"
    f".h{{font-family:'Segoe UI',Arial,sans-serif;background:{COR['fundo']};color:{COR['texto']};padding:14px 22px;font-size:12.5px;line-height:1.55}}"
    f".h h1{{font-family:'Segoe UI Semibold','Segoe UI',sans-serif;font-weight:600;font-size:26px;color:{COR['forte']};margin:4px 0 6px}}"
    f".h h2{{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:{COR['destaque']};margin:20px 0 8px;border-top:1px solid {COR['linha']};padding-top:10px}}"
    f".h h2 span{{letter-spacing:0;text-transform:none;color:{COR['suave']};font-weight:400;margin-left:10px}}"
    f".h .marca{{font-size:11px;letter-spacing:.28em;font-weight:700;color:{COR['ouro']}}}"
    f".h .sub{{color:{COR['suave']};max-width:980px}}"
    f".h .top{{background:{COR['painel']};border:1px solid {COR['linha']};border-left:5px solid {COR['destaque']};border-radius:10px;padding:16px 20px}}"
    f".h .kpis{{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:12px}}"
    f".h .kpi{{background:{COR['painel2']};border-radius:8px;padding:8px 12px}}"
    f".h .kpi .r{{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:{COR['suave']}}}"
    f".h .kpi b{{display:block;font-size:18px;color:{COR['forte']};font-weight:600}}"
    f".h .cards{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}}"
    f".h .card{{background:{COR['painel']};border:1px solid {COR['linha']};border-top:3px solid {COR['destaque']};border-radius:8px;padding:10px 12px}}"
    f".h .card .rt{{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:{COR['ouro']};font-weight:700}}"
    f".h .card h3{{font-size:15px;color:{COR['forte']};font-weight:600;margin:2px 0}}"
    f".h .card p{{margin:4px 0}} .h .card .cf{{border-top:1px dashed {COR['linha']};padding-top:6px;margin-top:6px;color:{COR['ok']};font-size:11.5px}}"
    f".h .q{{display:grid;grid-template-columns:110px 1fr;gap:10px;padding:6px 0;border-top:1px dashed {COR['linha']}}}"
    f".h .q .t{{color:{COR['ouro']};font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding-top:2px;font-weight:700}}"
    f".h .q b{{color:{COR['forte']};font-weight:600}} .h .q .md{{display:block;color:{COR['destaque']};font-family:Consolas,monospace;font-size:11.5px}}"
    f".h ul.no{{list-style:none}} .h ul.no li{{padding:5px 0 5px 18px;border-top:1px dashed {COR['linha']};position:relative}}"
    f".h ul.no li:before{{content:'×';position:absolute;left:2px;color:{COR['aviso']};font-weight:700}}"
    f".h .tag{{display:inline-block;background:{COR['painel2']};color:{COR['destaque']};border-radius:10px;padding:1px 8px;font-size:10px;margin-right:6px}}"
    f".h details{{background:{COR['painel']};border:1px solid {COR['linha']};border-left:4px solid {COR['destaque']};border-radius:6px;margin:5px 0;padding:6px 10px}}"
    f".h summary{{cursor:pointer;color:{COR['forte']};font-weight:600}} .h summary span{{color:{COR['suave']};font-weight:400}}"
    f".h .d{{color:{COR['texto']};margin:4px 0 2px 0}} .h .m{{border-top:1px dashed {COR['linha']};padding:5px 0}}"
    f".h .n{{color:{COR['destaque']};font-weight:600;font-family:Consolas,monospace}} .h .at{{color:{COR['aviso']}}}"
    f".h .pf .card b{{color:{COR['forte']};font-weight:600}} .h .pf .nm{{color:{COR['suave']};font-size:11px}} .h .pf .cf{{color:{COR['texto']}}}"
    f".h .lb{{margin:2px 0 10px}} .h .tc{{width:100%;border-collapse:collapse;font-size:11.5px}}"
    f".h .tc th{{text-align:left;color:{COR['suave']};font-weight:600;font-size:10px;letter-spacing:1px;text-transform:uppercase;padding:6px 8px;border-bottom:1px solid {COR['linha']}}}"
    f".h .tc td{{padding:7px 8px;border-bottom:1px solid {COR['linha']};vertical-align:top}} .h .tc b{{color:{COR['forte']}}}"
    f".h .tc .n{{color:{COR['ouro']};font-weight:700}} .h .tc .l{{color:{COR['destaque']}}} .h .tc .v{{color:{COR['ok']}}}"
    f".h .rod{{margin-top:18px;padding-top:10px;border-top:1px solid {COR['linha']};color:{COR['suave']};font-size:11px}}</style>"
)


def e(s):
    return html.escape(s or "", quote=False)


def realca(desc):
    return re.sub(r"(ATENÇÃO:[^<]*)", r"<span class='at'>\1</span>", e(desc))


def carrega():
    tables = T.load_model(D)
    rels = []
    rt = T.read_text(os.path.join(D, "relationships.tmdl"))
    for b in re.split(r"\n(?=relationship )", rt):
        fr = re.search(r"fromColumn: (.+)", b)
        to = re.search(r"toColumn: (.+)", b)
        if fr and to:
            rels.append((fr.group(1).strip(), to.group(1).strip(), "isActive: false" not in b, "bothDirections" in b))
    return tables, rels


CORSEG = {
    "Campeões": "#4ADE80",
    "Leais": "#22C55E",
    "Fiéis em potencial": "#8AD4FF",
    "Novos clientes": "#5AAEEB",
    "Promissores": "#3B82C4",
    "Em atenção": "#FBBF24",
    "Hibernando": "#FB923C",
    "Em risco": "#F87171",
    "Não pode perder": "#F472B6",
    "Dormentes": "#A78BFA",
    "Perdidos": "#94A3B8",
    "Recuperáveis": "#C4B5FD",
    "Inativos": "#5F7388",
}


def perfis():
    """Cartao por segmento: perfil de negocio (config/negocio.toml) + numeros da data de posicao (JSON da tela RFV)."""
    arq = os.path.join(RAIZ, "saida", "powerbi", "telas", "rfv.json")
    if not os.path.exists(arq):
        return ""
    with open(arq, encoding="utf-8") as f:
        d = json.load(f)
    na = len([s for s in d["seg"] if s[5] is not None])
    ta = sum(s[1] for s in d["seg"][:na]) or 1
    tv = sum(s[2] for s in d["seg"][:na]) or 1
    fmt = lambda v, c=0: f"{v:,.{c}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    h = (
        "<h2>Perfis e campanhas<span>quem é cada segmento do RFV, o que representa e como tratar "
        "(texto em config/negocio.toml, números na data de posição)</span></h2><div class='cards pf'>"
    )
    for i, s in enumerate(d["seg"]):
        nome, n, v, rec, fq, tk = s[:6]
        p = d["perfis"][nome]
        ativo = i < na
        num = (
            f"{fmt(n)} clientes · {fmt(100 * n / ta)}% da base ativa · {fmt(100 * v / tv)}% do valor"
            if ativo
            else f"{fmt(n)} clientes · fora da base ativa"
        )
        num += f" · recência média {fmt(rec)} dias · {fmt(fq, 1)} dias com compra" + (
            f" · ticket R$ {fmt(tk, 2)}" if tk else ""
        )
        h += (
            f"<div class='card' style='border-top-color:{CORSEG.get(nome, COR['destaque'])}'>"
            f"<div class='rt'>{'Base ativa' if ativo else 'Fora da base ativa'}</div><h3>{e(nome)}</h3>"
            f"<p class='nm'>{e(num)}</p><p><b>Quem são.</b> {e(p[0])}</p><p><b>O que representam.</b> {e(p[1])}</p>"
            f"<p><b>Objetivo.</b> {e(p[2])}</p><div class='cf'><b>Campanha.</b> {e(p[3])} {e(p[4])}<br>"
            f"<b>Canal.</b> {e(p[5])} <b>Meta.</b> {e(p[6])}</div></div>"
        )
    return h + "</div>"


def tecnicas():
    """Painel "Como foi feito": cada analise com a pergunta, a tecnica, as bibliotecas e a validacao
    (src/clientes/tecnicas.py, gravado em saida/powerbi/telas/tecnicas.json por clientes.telas)."""
    arq = os.path.join(RAIZ, "saida", "powerbi", "telas", "tecnicas.json")
    if not os.path.exists(arq):
        return ""
    with open(arq, encoding="utf-8") as f:
        ts = json.load(f)
    libs = sorted({x.strip() for t in ts for x in t[4].split(",")}, key=str.lower)
    h = (
        "<h2>Como foi feito<span>pergunta de negócio → técnica → biblioteca → validação; um notebook por análise</span></h2>"
        "<div class='lb'>" + "".join(f"<span class='tag'>{e(x)}</span>" for x in libs) + "</div><table class='tc'>"
        "<tr><th>#</th><th>Análise</th><th>Pergunta</th><th>Técnica</th><th>Bibliotecas</th><th>Validação</th><th>Tela</th></tr>"
    )
    for nb, an, pg, tc, lb, vl, tl in ts:
        h += (
            f"<tr><td class='n'>{e(nb or '·')}</td><td><b>{e(an)}</b></td><td>{e(pg)}</td><td>{e(tc)}</td>"
            f"<td class='l'>{e(lb)}</td><td class='v'>{e(vl)}</td><td>{e(tl)}</td></tr>"
        )
    return h + "</table>"


ORDEM_PASTAS = [
    "Vendas",
    "Clientes",
    "RFV",
    "Cohort",
    "Novos clientes",
    "CLV",
    "Risco",
    "Perdas e causas",
    "Simulador de campanhas",
    "Previsão da carteira",
    "Cupom",
    "Entrega",
    "Migração",
    "Apoio",
]


def pastas(fam):
    """Pastas de medidas na ordem de leitura; pasta nova entra no fim (nenhuma medida fica fora da Home)."""
    return [p for p in ORDEM_PASTAS if p in fam] + sorted(p for p in fam if p not in ORDEM_PASTAS)


def dicionario_md(tables, rels):
    """docs/dicionario.md: a mesma fonte da Home (TMDL, config/negocio.toml e JSON da tela RFV) em Markdown."""
    import tomllib

    with open(os.path.join(RAIZ, "config", "negocio.toml"), "rb") as f:
        cfg = tomllib.load(f)
    with open(os.path.join(RAIZ, "saida", "powerbi", "telas", "rfv.json"), encoding="utf-8") as f:
        d = json.load(f)
    fmt = lambda v, c=0: f"{v:,.{c}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    cel = lambda s: " ".join((s or "").split()).replace("|", "\\|")
    rv = cfg["rfv"]
    L = [
        "# Dicionário",
        "",
        "> Gerado por `tools/glossario.py` a partir do modelo semântico (TMDL), de `config/negocio.toml` e dos dados da "
        "tela RFV. Não edite à mão: mude a descrição no modelo ou o texto no config e rode "
        "`py -3.13 -X utf8 tools/glossario.py --apply`.",
        "",
        f"Data de posição dos números: {d['pos']}. Valores na escala da base mascarada.",
        "",
        "## Régua do RFV",
        "",
        "| Nota | Recência (dias sem comprar, até) | Frequência (dias com compra em 12 meses, a partir de) |",
        "|---|---|---|",
    ]
    for i, (r_, f_) in enumerate(zip(rv["recencia_ate"], rv["frequencia_minima"], strict=True)):
        L.append(f"| {5 - i} | {r_} | {f_} |")
    L += [
        "",
        f"Acima de {rv['recencia_ate'][-1]} dias o cliente sai da base ativa: até {rv['recuperavel_ate']} dias é "
        "**Recuperável**, acima disso **Inativo**. Por que faixas e não quintis: ver [premissas](premissas.md).",
        "",
        "## Segmentos",
        "",
        "| Segmento | Clientes | % da base ativa | % do valor | Recência média | Dias com compra | Ticket |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    na = len([s for s in d["seg"] if s[5] is not None])
    ta = sum(s[1] for s in d["seg"][:na]) or 1
    tv = sum(s[2] for s in d["seg"][:na]) or 1
    for i, s in enumerate(d["seg"]):
        nome, n, v, rec, fq, tk = s[:6]
        ativo = i < na
        L.append(
            f"| {nome} | {fmt(n)} | {fmt(100 * n / ta) + '%' if ativo else 'fora'} | "
            f"{fmt(100 * v / tv) + '%' if ativo else 'fora'} | {fmt(rec)} | {fmt(fq, 1)} | "
            f"{'R$ ' + fmt(tk, 2) if tk else '·'} |"
        )
    L += ["", "### Perfil e campanha de cada segmento", ""]
    for nome, p in d["perfis"].items():
        L += [
            f"**{nome}.** {p[0]} {p[1]}",
            "",
            f"- Objetivo: {p[2]}",
            f"- Campanha: {p[3]} {p[4]}",
            f"- Canal: {p[5]}",
            f"- Meta: {p[6]}",
            "",
        ]
    L += [
        "## Quadrantes da matriz de valor",
        "",
        "Clientes ativos com 2 ou mais compras em 12 meses; o ponto médio é a mediana de cada eixo.",
        "",
        "| Quadrante | Regra | Quem são | Política |",
        "|---|---|---|---|",
    ]
    for nome, q in cfg["quadrantes"].items():
        L.append(f"| {nome} | {cel(q['regra'])} | {cel(q['quem'])} | {cel(q['campanha'])} |")
    met = tables["Medidas"]
    meds = [m for m in met.measures() if not m.is_hidden]
    fam = {}
    for m in meds:
        fam.setdefault((m.display_folder or "Outras").split("\\")[0], []).append(m)
    L += ["", f"## Medidas ({len(meds)})", "", cel(met.table_desc), ""]
    for p in pastas(fam):
        L += [f"### {p}", "", "| Medida | O que mede |", "|---|---|"]
        L += [f"| `[{T.unq(m.name)}]` | {cel(m.description)} |" for m in fam[p]]
        L.append("")
    vis = {n: t for n, t in tables.items() if n not in (TAB, "Medidas")}
    papel = lambda n: 0 if n.startswith("f") else 1 if n.startswith("d") else 2
    rot = {0: "fato", 1: "dimensão", 2: "apoio"}
    L += [f"## Tabelas ({len(vis)})", ""]
    for n in sorted(vis, key=lambda n: (papel(n), n)):
        tf = vis[n]
        cols = [c for c in tf.columns() if not c.is_hidden]
        L += [f"### {n}", "", f"*{rot[papel(n)]}*. {cel(tf.table_desc)}", ""]
        if cols:
            L += ["| Coluna | Descrição |", "|---|---|"]
            L += [f"| {T.unq(c.name)} | {cel(c.description)} |" for c in cols]
            L.append("")
    L += [f"## Relacionamentos ({len(rels)})", "", "| De | Para | Observação |", "|---|---|---|"]
    for fr, to, ativo, bi in rels:
        obs = ", ".join(x for x, ok in (("inativa", not ativo), ("bidirecional", bi)) if ok) or "muitos para um"
        L.append(f"| `{fr}` | `{to}` | {obs} |")
    with open(os.path.join(RAIZ, "docs", "dicionario.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")


def secoes(tables, rels):
    vis = {n: t for n, t in tables.items() if n != TAB}
    met = tables.get("Medidas")
    meds = [m for m in met.measures() if not m.is_hidden] if met else []
    blocos = [
        "<div class='top'><div class='marca'>PORTFÓLIO · CLIENTES · RFV · COHORT · RISCO</div><h1>Clientes de food service: quem volta, quem sai e quanto vale</h1>"
        f"<div class='sub'>{e(RESUMO)}</div><div class='kpis'>"
        "<div class='kpi'><span class='r'>Data de posição</span><b>[[POSICAO]]</b></div>"
        "<div class='kpi'><span class='r'>Período da base</span><b>[[PERIODO]]</b></div>"
        "<div class='kpi'><span class='r'>Pedidos</span><b>[[PEDIDOS]]</b></div>"
        "<div class='kpi'><span class='r'>Clientes identificados</span><b>[[CLIENTES]]</b></div>"
        f"<div class='kpi'><span class='r'>Medidas · tabelas</span><b>{len(meds)} · {len(vis) - 1}</b></div></div></div>"
    ]
    h = "<h2>O que o modelo entrega<span>uma análise por cartão, com a conferência entre o Python e o DAX</span></h2><div class='cards'>"
    for c in ENTREGA:
        h += (
            f"<div class='card'><div class='rt'>Calculado em {e(c['tema'])}</div><h3>{e(c['nome'])}</h3>"
            f"<p>{e(c['entrega'])}</p><p><span class='tag'>{e(c['fato'])}</span>{e(c['grao'])}</p><div class='cf'>Conferência: {e(c['conf'])}</div></div>"
        )
    blocos.append(h + "</div>")
    blocos.append(tecnicas())
    blocos.append(perfis())
    h = "<h2>Perguntas que o modelo responde<span>exemplos, com a medida que responde</span></h2>"
    for tema, p, m in PERGUNTAS:
        h += (
            f"<div class='q'><div class='t'>{e(tema)}</div><div><b>{e(p)}</b><span class='md'>{e(m)}</span></div></div>"
        )
    blocos.append(h)
    blocos.append(
        "<h2>O que o modelo não responde<span>limites da base e da máscara</span></h2><ul class='no'>"
        + "".join(f"<li>{e(x)}</li>" for x in NAO_RESPONDE)
        + "</ul>"
    )
    h = "<h2>Armadilhas<span>leia antes de concluir</span></h2>"
    for a, c in ARMADILHAS:
        h += f"<details><summary>{e(a)}</summary><div class='d'>{e(c)}</div></details>"
    blocos.append(h)
    papel = lambda n: 0 if n.startswith("f") else 1 if n.startswith("d") else 2
    ordem = sorted((n for n in vis if n != "Medidas"), key=lambda n: (papel(n), n))
    rot = {0: "fato", 1: "dimensão", 2: "apoio"}
    h = "<h2>Tabelas<span>clique para ver as colunas</span></h2>"
    for n in ordem:
        tf = vis[n]
        cols = [c for c in tf.columns() if not c.is_hidden]
        item = (
            f"<details><summary>{e(n)} <span>· {rot[papel(n)]} · {len(cols)} colunas</span></summary>"
            f"<div class='d'>{realca(tf.table_desc)}</div>"
        )
        for c in cols:
            item += f"<div class='m'><span class='n'>{e(T.unq(c.name))}</span> {realca(c.description)}</div>"
        item += "</details>"
        if len(h) + len(item) > LIM - len(CSS) - 2000:
            blocos.append(h)
            h = ""
        h += item
    blocos.append(h)
    fam = {}
    for m in meds:
        fam.setdefault((m.display_folder or "Outras").split("\\")[0], []).append(m)
    h = f"<h2>Medidas<span>{len(meds)} medidas na tabela Medidas, uma pasta por tema</span></h2><div class='d'>{realca(met.table_desc)}</div>"
    for raiz in pastas(fam):
        ms = fam.get(raiz)
        if not ms:
            continue
        h += f"<details><summary>{e(raiz)} <span>· {len(ms)} medidas</span></summary>"
        for m in ms:
            h += f"<div class='m'><span class='n'>[{e(T.unq(m.name))}]</span> {realca(m.description)}</div>"
        h += "</details>"
    blocos.append(h)
    h = f"<h2>Relacionamentos<span>{len(rels)} ligações de muitos para um, da dimensão para o fato</span></h2>"
    for fr, to, ativo, bi in rels:
        h += (
            f"<div class='m'><span class='n'>{e(fr)}</span> → <span class='n'>{e(to)}</span> "
            f"{'' if ativo else '<span class=tag>inativa</span>'}{'<span class=tag>bidirecional</span>' if bi else ''}</div>"
        )
    h += (
        "<div class='rod'>Dados: parquet em saida/powerbi, gravados por python -m clientes.exportar a partir da base mascarada em dados/. "
        "Notebooks 01 a 16 explicam cada análise. Página gerada por tools/glossario.py.</div>"
    )
    blocos.append(h)
    return blocos


def trechos(blocos):
    out, cur = [], ""
    for b in blocos:
        if len(b) > LIM - len(CSS) - 40:
            raise SystemExit(f"bloco grande demais ({len(b)}): divida a seção")
        if len(cur) + len(b) > LIM - len(CSS) - 40:
            out.append(cur)
            cur = ""
        cur += b
    if cur:
        out.append(cur)
    return [CSS + "<div class='h'>" + t + "</div>" for t in out]


def tabela_dicionario(ts):
    tg = lambda *p: str(uuid.uuid5(NS, "/".join(p)))
    dq = lambda s: '"' + s.replace('"', '""') + '"'
    s = (
        "/// Infraestrutura da página Home, não é dado de negócio: o HTML da Home em trechos de até "
        f"{LIM} caracteres (o visual HTML Content aceita no máximo 32.766 por valor). Gerada por tools/glossario.py a partir do TMDL; "
        "não editar à mão.\n"
    )
    s += f"table {T.q(TAB)}\n\tisHidden\n\tlineageTag: {tg(TAB, 'table')}\n\n"
    s += "\t/// HTML da Home: o trecho da linha (Ordem), com a data de posição, o período e os totais preenchidos na hora. Só para o visual HTML Content.\n"
    s += (
        f"\tmeasure {T.q(MED)} =\n"
        f"\t\t\tVAR _t = SELECTEDVALUE ( {T.q(TAB)}[Trecho] )\n"
        '\t\t\tVAR _s1 = SUBSTITUTE ( _t, "[[POSICAO]]", FORMAT ( [Apoio @ Posição dos modelos], "dd/mm/yyyy" ) )\n'
        '\t\t\tVAR _s2 = SUBSTITUTE ( _s1, "[[PERIODO]]", FORMAT ( [Apoio @ Primeiro pedido], "mm/yyyy" ) & " a " & FORMAT ( [Apoio @ Último pedido], "mm/yyyy" ) )\n'
        '\t\t\tVAR _s3 = SUBSTITUTE ( _s2, "[[PEDIDOS]]", FORMAT ( CALCULATE ( [Pedidos], REMOVEFILTERS () ), "#,0" ) )\n'
        '\t\t\tRETURN SUBSTITUTE ( _s3, "[[CLIENTES]]", FORMAT ( CALCULATE ( [Clientes compradores], REMOVEFILTERS () ), "#,0" ) )\n'
        f"\t\tisHidden\n\t\tlineageTag: {tg(TAB, 'measure', MED)}\n\n"
    )
    for c, tp, ds in (
        ("Ordem", "int64", "Ordem do trecho na montagem do HTML."),
        ("Trecho", "string", "Pedaço do HTML da Home (o Power BI limita o tamanho do texto por célula)."),
    ):
        s += (
            f"\t/// {ds}\n\tcolumn {c}\n\t\tdataType: {tp}\n\t\tisHidden\n\t\tlineageTag: {tg(TAB, 'column', c)}\n\t\tsummarizeBy: none\n"
            f"\t\tisNameInferred\n\t\tsourceColumn: [{c}]\n\n"
        )
    s += f'\tpartition {T.q(TAB)} = calculated\n\t\tmode: import\n\t\tsource =\n\t\t\t\tDATATABLE (\n\t\t\t\t"Ordem", INTEGER,\n\t\t\t\t"Trecho", STRING,\n\t\t\t\t{{\n'
    s += ",\n".join(f"\t\t\t\t\t{{ {i}, {dq(t)} }}" for i, t in enumerate(ts, 1)) + "\n\t\t\t\t}\n\t\t\t\t)\n\n"
    return s


def jdump(p, obj):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(json.dumps(obj, ensure_ascii=False, indent=2))


def relatorio():
    defs = os.path.join(REP, "definition")
    pdir = os.path.join(defs, "pages")
    os.makedirs(os.path.join(pdir, PAGINA, "visuals", VISUAL), exist_ok=True)
    lit = lambda v: {"expr": {"Literal": {"Value": v}}}
    jdump(
        os.path.join(pdir, PAGINA, "page.json"),
        {
            "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.0.0/schema.json",
            "name": PAGINA,
            "displayName": "Home",
            "displayOption": "FitToPage",
            "height": 720,
            "width": 1280,
            "objects": {
                "background": [
                    {"properties": {"color": {"solid": {"color": lit(f"'{COR['fundo']}'")}}, "transparency": lit("0D")}}
                ]
            },
        },
    )
    campo = lambda tipo, prop: {tipo: {"Expression": {"SourceRef": {"Entity": TAB}}, "Property": prop}}
    jdump(
        os.path.join(pdir, PAGINA, "visuals", VISUAL, "visual.json"),
        {
            "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.6.0/schema.json",
            "name": VISUAL,
            "position": {"x": 0, "y": TOPO, "z": 0, "height": 720 - TOPO, "width": 1280, "tabOrder": 0},
            "visual": {
                "visualType": HTMLC,
                "query": {
                    "queryState": {
                        "content": {
                            "projections": [
                                {"field": campo("Measure", MED), "queryRef": f"{TAB}.{MED}", "nativeQueryRef": MED}
                            ]
                        },
                        "sampling": {
                            "projections": [
                                {
                                    "field": campo("Column", "Ordem"),
                                    "queryRef": f"{TAB}.Ordem",
                                    "nativeQueryRef": "Ordem",
                                }
                            ]
                        },
                    },
                    "sortDefinition": {
                        "sort": [{"field": campo("Column", "Ordem"), "direction": "Ascending"}],
                        "isDefaultSort": True,
                    },
                },
                "objects": {"compatibility": [{"properties": {"legacyRendering": lit("true")}}]},
                "visualContainerObjects": {
                    k: [{"properties": {"show": lit("false")}}] for k in ("background", "title", "dropShadow", "border")
                }
                | {"padding": [{"properties": {k: lit("0D") for k in ("top", "bottom", "left", "right")}}]},
                "drillFilterOtherVisuals": True,
            },
        },
    )
    abas(os.path.join(pdir, PAGINA, "visuals"), lit)
    pj = os.path.join(pdir, "pages.json")
    pg = json.load(open(pj, encoding="utf-8-sig"))
    # a Home (aba Dicionario) entra logo depois das telas HTML (ids h..); sem telas HTML, abre o relatorio
    resto = [x for x in pg["pageOrder"] if x != PAGINA]
    n = sum(1 for x in resto if x.startswith("h"))
    pg["pageOrder"] = resto[:n] + [PAGINA] + resto[n:]
    pg["activePageName"] = pg["pageOrder"][0]
    jdump(pj, pg)
    rp = os.path.join(defs, "report.json")
    r = json.load(open(rp, encoding="utf-8-sig"))
    r["publicCustomVisuals"] = [HTMLC]
    jdump(rp, r)


def abas(vdir, lit):
    """Barra de abas da Home: as telas HTML desenham as abas no proprio HTML e tem botoes invisiveis por cima; aqui o
    HTML e o dicionario, entao as abas sao botoes visiveis nas mesmas posicoes (telas.caixas_abas), e a navegacao volta."""
    import telas

    for d in os.listdir(vdir):
        if d.startswith("nav"):
            for f in os.listdir(os.path.join(vdir, d)):
                os.remove(os.path.join(vdir, d, f))
            os.rmdir(os.path.join(vdir, d))
    cor = lambda c: {"solid": {"color": lit(f"'{c}'")}}
    desl = [{"properties": {"show": lit("false")}}]
    caixas = telas.caixas_abas()
    x0 = min(c[0] for c in caixas.values()) - 4
    x1 = max(c[0] + c[2] for c in caixas.values()) + 4
    fundo = {
        "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.6.0/schema.json",
        "name": "navfundo",
        "position": {"x": x0, "y": 14, "z": 1000, "width": x1 - x0, "height": 44, "tabOrder": 1000},
        "visual": {
            "visualType": "shape",
            "objects": {
                "shape": [{"properties": {"tileShape": lit("'rectangleRounded'"), "roundEdge": lit("22L")}}],
                "fill": [
                    {
                        "properties": {"fillColor": cor(COR["painel"]), "transparency": lit("20D")},
                        "selector": {"id": "default"},
                    }
                ],
                "outline": [{"properties": {"show": lit("true"), "lineColor": cor(COR["linha"]), "weight": lit("1D")}}],
            },
            "visualContainerObjects": {k: desl for k in ("title", "background", "border", "dropShadow")},
            "drillFilterOtherVisuals": True,
        },
    }
    jdump(os.path.join(vdir, "navfundo", "visual.json"), fundo)
    rot = {a[0]: a[1] for a in telas.ABAS}
    for chave, (x, y, w, h, _) in caixas.items():
        atual = chave == "dic"
        txt = {
            "text": lit(f"'{rot[chave]}'"),
            "fontSize": lit("10D"),
            "fontFamily": lit("'Segoe UI'"),
            "fontColor": cor("#040B14" if atual else COR["texto"]),
            "horizontalAlignment": lit("'center'"),
        }
        vis = {"show": lit("true"), "tooltipPlaceholderText": lit(f"'{rot[chave]}'")}
        if not atual:
            vis.update({"type": lit("'PageNavigation'"), "navigationSection": lit(f"'{telas.destino(chave)}'")})
        v = {
            "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.6.0/schema.json",
            "name": f"nav{chave}",
            "position": {"x": x, "y": y, "z": 2000, "width": w, "height": h, "tabOrder": 2000},
            "visual": {
                "visualType": "actionButton",
                "objects": {
                    "icon": desl,
                    "outline": desl,
                    "text": [{"properties": {"show": lit("true")}}, {"properties": txt, "selector": {"id": "default"}}],
                    "fill": [
                        {"properties": {"show": lit("true")}},
                        {
                            "properties": {
                                "fillColor": cor(COR["destaque"] if atual else "#FFFFFF"),
                                "transparency": lit("0D" if atual else "100D"),
                            },
                            "selector": {"id": "default"},
                        },
                        {
                            "properties": {
                                "fillColor": cor(COR["destaque"] if atual else "#FFFFFF"),
                                "transparency": lit("0D" if atual else "92D"),
                            },
                            "selector": {"id": "hover"},
                        },
                    ],
                    "shape": [{"properties": {"roundEdge": lit("15L")}, "selector": {"id": "default"}}],
                },
                "visualContainerObjects": {"visualLink": [{"properties": vis}]}
                | {k: desl for k in ("title", "background", "border", "dropShadow")},
                "drillFilterOtherVisuals": True,
            },
        }
        jdump(os.path.join(vdir, f"nav{chave}", "visual.json"), v)


def model_ref():
    p = os.path.join(D, "model.tmdl")
    txt = T.read_text(p)
    ref = f"ref table {T.q(TAB)}"
    if ref not in txt:
        T.write_text(p, txt.rstrip("\n") + "\n" + ref + "\n")


def main():
    tables, rels = carrega()
    ts = trechos(secoes(tables, rels))
    prev = os.path.join(AQUI, "glossario_preview.html")
    with open(prev, "w", encoding="utf-8") as f:
        f.write(
            f"<html><head><meta charset='utf-8'></head><body style='margin:0;background:{COR['fundo']}'>"
            + "".join(
                t.replace("[[POSICAO]]", "30/11/2023")
                .replace("[[PERIODO]]", "10/2021 a 11/2023")
                .replace("[[PEDIDOS]]", "122.091")
                .replace("[[CLIENTES]]", "7.193")
                for t in ts
            )
            + "</body></html>"
        )
    print(f"trechos: {len(ts)}; maior: {max(len(t) for t in ts)} caracteres; total {sum(len(t) for t in ts)}")
    if APLICA:
        T.write_text(os.path.join(D, "tables", f"{TAB}.tmdl"), tabela_dicionario(ts))
        model_ref()
        relatorio()
        dicionario_md(tables, rels)
        print("APLICADO: tabela 'Dicionário do Modelo' + Home + docs/dicionario.md")
    else:
        print("SIMULAÇÃO: preview em tools/glossario_preview.html")


if __name__ == "__main__":
    main()
