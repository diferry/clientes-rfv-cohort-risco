# Previsões

O case tem cinco modelos que olham para frente. Cada um foi validado em dados que não viu no treino, e o resultado
da validação decide para que o modelo serve. Os valores em R$ estão na escala da base mascarada; a data de posição é
30/11/2023 no calendário publicado.

| Modelo | Prevê | Técnica | Validação | Serve para |
|---|---|---|---|---|
| CLV (05) | compras e valor de cada cliente em 12 meses | MBG/NBD + Gamma-Gamma | 26 semanas fora da amostra: −11% no total de compras | valor em jogo de cada cliente |
| Abandono (09) | chance de não comprar nos próximos 90 dias | média do MBG/NBD com boosting monotônico | AUC 0,73 a 0,79 em 4 datas de posição | **ordenar** quem contatar |
| Positivação (10) | chance de o novo fazer a 2ª compra | chance condicionada ao tempo de silêncio | a 1ª compra não prevê (AUC 0,51) | régua de boas-vindas |
| Carteira (13) | base ativa e receita em 3, 6 e 12 meses | cadeia de Markov trimestral com entrada de novos | backtest: ~18% de erro em 3 meses | **comparar cenários** |
| Receita por grupo (14) | receita de novos, recorrentes e retornos em 3 meses | suavização exponencial (ETS) | não ganha da média simples dos 3 últimos meses | **faixa** de 80% |

## CLV: quanto vale cada cliente

O MBG/NBD estima, para cada cliente, a chance de ainda estar ativo e o número de compras futuras a partir de três
números: quantas vezes comprou, quando foi a última compra e há quanto tempo é cliente. O Gamma-Gamma estima o valor
por compra. O CLV de 12 meses é o produto dos dois.

- **Resultado:** R$ 283 mil para a base em 12 meses.
- **Validação:** treino até uma data, previsão das 26 semanas seguintes e comparação com o real. Erro de −11% no total
  de compras: o modelo é conservador.
- **Limite:** o modelo assume que o cliente "morre" uma vez e não volta. Para Recuperáveis e Inativos, ele subestima a
  volta.

## Abandono: quem vai sair

Abandono é o cliente recorrente ativo (2 ou mais compras em 12 meses e compra nos últimos 90 dias) não comprar nos 90
dias seguintes. A probabilidade é a média de dois modelos:

- o MBG/NBD do CLV, que entende o ritmo de cada cliente;
- um gradient boosting com restrições de monotonia (mais dias de silêncio nunca diminuem o risco, mais frequência nunca
  aumenta), que capta padrões que o MBG/NBD não vê, como queda recente de frequência e entrega lenta.

O motivo por cliente vem dos valores SHAP do boosting.

- **Validação temporal:** treino em datas cujo rótulo fecha antes da data de teste, em quatro posições. AUC de 0,73 a
  0,79. Em qualquer par sorteado de um cliente que saiu e um que ficou, o modelo dá risco maior ao que saiu em 73% a
  79% das vezes.
- **Calibração:** a probabilidade média fica ~10 p.p. abaixo do abandono real. Por isso a perda esperada (R$ 69,2 mil)
  é um **piso**, e o modelo serve para ordenar, não para orçar.
- **Limite:** o modelo vê comportamento de compra e entrega, não satisfação, preço ou concorrente. 87% da perda fica
  atribuída a sinais de comportamento que dizem quem sai, mas não por quê.

## Positivação: o novo vai voltar?

A tentativa de prever a 2ª compra pela 1ª (loja, dia, hora, ticket, cupom, produto) não funciona: AUC 0,51, igual ao
acaso. O que muda a chance é o tempo desde a 1ª compra:

| Dias sem voltar | Chance de 2ª compra em 90 dias |
|---:|---:|
| 0 | 28% |
| 7 | 20% |
| 30 | 11% |

A previsão para cada cliente na janela é essa curva. Hoje há 434 clientes novos na janela e ~40 voltas esperadas.

- **Limite:** todos os clientes com o mesmo número de dias têm a mesma chance. A régua de boas-vindas é uma só; o que
  muda é o momento.

## Carteira: como fica a base em 12 meses

A cadeia de Markov trimestral leva cada segmento para os outros pela frequência observada de migração, com a entrada
de novos clientes no ritmo histórico. Duas calibragens: ritmo médio (todos os trimestres) e ritmo recente (últimos 3).
A faixa de 80% vem do sorteio de trimestres da história.

| Cenário (ritmo médio) | Base ativa em 12 meses | Diferença |
|---|---:|---|
| Hoje | 1.245 | — |
| Sem campanha | 1.822 (faixa de 1.464 a 2.192) | — |
| Contato sem cupom | 2.091 (faixa de 1.728 a 2.472) | +269 ativos; ~R$ 15 mil de resultado no teto |
| Contato + cupom na recuperação | 2.394 (faixa de 2.022 a 2.783) | +572 ativos; ~R$ 20 mil no teto, mas −R$ 5,5 mil no piso |

No ritmo recente, a base sem campanha chega a 1.439 em 12 meses.

- **Backtest:** previsões feitas em datas passadas, comparadas com o que aconteceu: ~18% de erro em 3 meses, sem ganhar
  de forma consistente da regra ingênua ("fica igual").
- **Por que o nível erra:** a identificação de clientes caiu de 25% para 14% dos pedidos no período. A carteira
  identificada encolhe em parte por captura, e o modelo não sabe disso.
- **Para que serve:** a **diferença** entre cenários. O erro de nível afeta todos os cenários igualmente.
- **Limite:** quem volta pela campanha se comporta, na cadeia, como quem voltou sozinho. Se o cliente do cupom compra
  uma vez e some, o ganho do cupom desaparece. É isso que o teste com controle precisa medir.

## Receita por grupo: projeção de 3 meses (tela Metas)

A receita mensal de cada grupo é projetada por ETS (statsmodels), com faixa de 80% e o custo de desconto esperado (taxa
histórica de desconto do grupo × receita).

| Grupo | dez/23 | jan/24 | fev/24 | Desconto esperado/mês |
|---|---:|---:|---:|---:|
| Novos | R$ 6,7 mil (2,7 a 10,7) | R$ 6,5 mil | R$ 6,3 mil | ~R$ 1,1 mil (16,9%) |
| Recorrentes | R$ 23,7 mil (21,0 a 26,4) | R$ 23,9 mil | R$ 24,0 mil | ~R$ 3,4 mil (14,2%) |
| Retornos | R$ 5,6 mil (4,5 a 6,6) | R$ 5,7 mil | R$ 5,8 mil | ~R$ 0,9 mil (16,6%) |

**Backtest contra a média simples dos 3 últimos meses** (erro absoluto médio, previsões de 1 a 3 meses):

| Grupo | ETS | Média simples |
|---|---:|---:|
| Novos | 37% | 41% |
| Recorrentes | 10% | 8% |
| Retornos | 28% | 28% |
| Geral | 25% | 26% |

O ETS não ganha da média simples. O resultado fica no case porque é o achado honesto: com 23 meses de história e uma
série que muda de nível, nenhum modelo de série temporal vai prever bem. A projeção vale pela **faixa**, que mostra o
quanto a receita de novos é incerta (de R$ 2,7 mil a R$ 10,7 mil no 1º mês), e não pelo número central.

## O que melhoraria as previsões

| Melhoria | Efeito esperado |
|---|---|
| Identificar o cliente no salão e no balcão | Base maior e estável; a carteira deixa de encolher por captura |
| Registrar campanhas com grupo de controle | Uplift medido em vez de assumido; a previsão com campanha deixa de ser cenário |
| Mais história (36+ meses) | Sazonalidade anual estimável no ETS |
| Pesquisa de motivo (NPS ou pesquisa curta) | O modelo de abandono passa a ver satisfação, não só comportamento |
