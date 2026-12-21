# Análises

Uma seção por notebook: a pergunta, a técnica, o resultado e o que ele quer dizer para o negócio. Os números estão na
data de posição (30/11/2023 no calendário publicado) e, quando em R$, na escala da base mascarada. As premissas de
cada análise estão em [premissas.md](premissas.md); as previsões têm documento próprio em
[previsoes.md](previsoes.md).

| # | Análise | Técnica | Bibliotecas | Validação |
|---|---|---|---|---|
| 01 | Conhecendo a base | perfil por canal e tipo de pedido | pandas, duckdb | contagens conferidas com o case de origem |
| 02 | RFV | notas por faixa do ciclo, 13 segmentos | pandas, scikit-learn | DAX = Python nos 13 segmentos em duas datas |
| 03 | Cohort | retenção por safra, LTV acumulado | pandas, seaborn | DAX = Python na matriz |
| 04 | Sobrevivência | Kaplan-Meier, Cox | lifelines | HR do cupom com p = 0,02 |
| 05 | CLV | MBG/NBD + Gamma-Gamma | pymc-marketing | 26 semanas fora da amostra: −11% |
| 06 | Migração | cadeia de Markov entre segmentos | numpy, pandas | backtest: 22% de erro |
| 07 | Desconto na entrada | ponderação por propensão (IPW) | scikit-learn | balanceamento das covariáveis |
| 08 | Operação e abandono | efeito fixo por cliente | pandas | IC de 90% por bootstrap |
| 09 | Matriz de risco | MBG/NBD + boosting monotônico, SHAP | scikit-learn, shap | AUC 0,73–0,79 em 4 datas |
| 10 | Novos clientes | chance pelo tempo de silêncio, Kaplan-Meier | lifelines, scikit-learn | 1ª compra não prevê (AUC 0,51) |
| 11 | Perdas e causas | repartição SHAP, teste causa a causa | pandas, numpy | soma das causas = perda total |
| 12 | Simulador de campanhas | ponto de equilíbrio, poder do teste | scipy, numpy | DAX = Python por público |
| 13 | Previsão da carteira | Markov trimestral com entrada de novos | numpy, pandas | backtest: 18% em 3 meses |
| 14 | Metas e projeção | ETS, programação linear | statsmodels, scipy | ETS × média simples |
| 15 | Cesta e cross-sell | FP-Growth e regras de associação | mlxtend | itens somam o pedido |
| 16 | Fidelidade e engajamento | simulador sobre a frequência real | pandas, numpy | empate conferido JS = Python |

---

## 01 · Conhecendo a base

**Pergunta.** O que a base permite responder?

**Resultado.** 122.939 pedidos em 26 meses, 24.296 com cliente identificado (19,8%), 7.305 clientes. A entrega identifica
~58% dos pedidos; salão e ficha, 0%. A fração identificada cai de 25% para 14% no período.

**Leitura.** Toda análise de cliente fala de quem pede por entrega. A queda da identificação é o primeiro achado do
case: parte do encolhimento da carteira é perda de captura, não de cliente.

## 02 · RFV

**Pergunta.** Quem é quem na carteira?

**Técnica.** Recência e frequência em notas de 1 a 5 pelas faixas do ciclo do negócio (não por quintil) e 13
segmentos por uma grade R × F editável. O valor (ticket) entra como terceira dimensão nas barras da tela. Os cortes
são validados pela chance de voltar em cada faixa e comparados com quintis e K-Means.

**Resultado.** 1.245 clientes ativos. Campeões são 3% da base ativa e 18% do valor; Leais, 7% e 22%. Em risco e Não
pode perder somam 14% dos clientes e 30% do valor. Perdidos são 48% dos clientes e 15% do valor. Fora da base ativa:
1.369 Recuperáveis e 4.579 Inativos.

**Leitura.** 13% dos clientes ativos (Campeões, Leais, Não pode perder) concentram 53% do valor. Quase um terço do valor está em clientes que já esfriaram (Em risco, Não pode perder): é o que a matriz de risco ataca.

## 03 · Cohort

**Pergunta.** Os clientes voltam? Quanto vale uma safra?

**Técnica.** Safra = mês da 1ª compra; retenção em clientes e em receita, mês a mês; LTV acumulado por safra.

**Resultado.** A queda mais forte é do mês 0 para o mês 1 (safra jan/22: 312 → 54 → 39 → 28).

**Leitura.** O primeiro mês decide a safra. Esforço de retenção no mês 1 vale mais que no mês 6.

## 04 · Sobrevivência

**Pergunta.** Quanto tempo até o cliente voltar ou sumir?

**Técnica.** Kaplan-Meier por segmento e loja; modelo de Cox com covariáveis da entrada.

**Resultado.** Entrar com cupom reduz a taxa de volta (HR 0,87; p = 0,02).

**Leitura.** O cupom de entrada traz um cliente que volta mais devagar. A análise 07 mede quanto isso custa.

## 05 · CLV

**Pergunta.** Quanto vale cada cliente nos próximos 12 meses?

**Técnica.** MBG/NBD (chance de estar ativo e número de compras) e Gamma-Gamma (valor por compra), com pymc-marketing.

**Resultado.** CLV total de R$ 283 mil em 12 meses. Em 26 semanas fora da amostra, o modelo erra −11% no total de
compras.

**Leitura.** O CLV é a base do "valor em jogo" da matriz de risco: diz quanto se perde se o cliente sair.

## 06 · Migração

**Pergunta.** Para onde cada segmento vai em 3 meses?

**Técnica.** Matriz de transição trimestral entre segmentos (cadeia de Markov).

**Resultado.** O backtest erra 22%; a matriz serve para comparar cenários. A trajetória dos novos (tela Migração,
sankey) mostra que 71% estão inativos aos 3 meses, e que quem é fiel aos 6 meses continua fiel aos 12 em 52% dos
casos.

**Leitura.** O hábito, quando se forma, segura. O trabalho está em formá-lo nos primeiros 3 meses.

## 07 · Desconto na entrada

**Pergunta.** O cupom da 1ª compra traz cliente melhor?

**Técnica.** Ponderação pela probabilidade inversa de entrar com cupom (IPW, regressão logística), com intervalo de
90% por bootstrap. O bruto mistura perfil com efeito; o ajustado compara clientes parecidos.

**Resultado.** Quem entra com cupom rende −R$ 48,17 em 12 meses (IC de −R$ 77,30 a −R$ 24,23).

**Leitura.** O cupom compra a primeira compra, não o cliente. Se o objetivo é carteira, o cupom de entrada precisa ser
condicionado (ex.: à identificação ou à 2ª compra).

## 08 · Operação e abandono

**Pergunta.** Entrega lenta faz o cliente sumir?

**Técnica.** Efeito fixo por cliente: compara o mesmo cliente com e sem atraso. O bruto engana (paradoxo de Simpson):
quem pede muito pega mais atraso e também volta mais.

**Resultado.** Entrega acima de 75 minutos: −3,2 p.p. na chance de voltar em 60 dias (IC de −4,9 a −1,8). No bruto,
o sinal sai trocado (+2,3 p.p.).

**Leitura.** É a única causa operacional com efeito confirmado. Vale ~43 voltas e R$ 1.690 por ano na escala da base.

## 09 · Matriz de risco

**Pergunta.** Quem está saindo, quanto isso custa e por quê?

**Técnica.** Probabilidade de abandono em 90 dias = média do MBG/NBD com gradient boosting monotônico (as restrições
de monotonia impedem que, por exemplo, mais dias sem comprar diminuam o risco). Motivo por cliente com SHAP. Grade
5 × 5 de risco × valor em jogo, e ação por célula.

**Resultado.** 746 clientes recorrentes ativos e R$ 69,2 mil de perda esperada em 12 meses. Os 20% maiores concentram
42% da perda. AUC de 0,73 a 0,79 em quatro datas de posição (treino sempre antes do teste).

| Ação | Clientes | Perda esperada |
|---|---:|---:|
| 1 · contato pessoal e oferta sob medida | 16 | R$ 4,3 mil |
| 2 · régua automática com benefício | 115 | R$ 10,9 mil |
| 3 · acompanhar de perto a próxima compra | 66 | R$ 11,9 mil |
| 4 · lembrete automático, sem custo | 289 | R$ 17,8 mil |
| 5 · manter: relacionamento sem cupom | 217 | R$ 22,1 mil |
| 6 · sem ação | 43 | R$ 2,4 mil |

**Leitura.** A lista sai ordenada por perda esperada, com o motivo de cada cliente ("51 dias sem comprar; silêncio de
9,4× o intervalo habitual"). A maior perda está em clientes de valor alto e risco ainda baixo (ação 5): não pedem
cupom, pedem atenção. A perda esperada é um piso: os modelos ficam ~10 p.p. abaixo do abandono real na validação.

## 10 · Novos clientes

**Pergunta.** O que faz o cliente novo voltar?

**Técnica.** Chance de 2ª compra condicionada ao tempo de silêncio; permanência no 1º ano por Kaplan-Meier; tentativa
de prever a volta pelas características da 1ª compra.

**Resultado.** A 1ª compra não prevê a volta (AUC 0,51). O tempo de silêncio prevê: 28% de chance logo depois da 1ª
compra, 20% com 7 dias, 11% com 30. Quem faz a 2ª compra fica 167 dias ativo no 1º ano; quem não faz, 90. Funil em 12
meses: 2.995 novos → 42% fazem a 2ª compra (mediana de 38 dias) → 25% a 3ª → 14% chegam a 5 dias com compra → 4%
viram Campeões.

**Leitura.** O momento de agir é a primeira semana, e a mensagem é a mesma para todos (não há perfil que separe quem
volta). A 2ª compra é a maior perda do funil.

## 11 · Perdas e causas

**Pergunta.** De onde vem a perda esperada?

**Técnica.** A perda de cada cliente é repartida entre os fatores do modelo de risco pelos valores SHAP; cada causa
que a empresa controla é testada à parte, com efeito fixo por cliente.

**Resultado.** Queda de frequência 29%, silêncio 28%, pouca frequência no ano 16%, ritmo irregular 13%, entrega lenta
13%. Testadas: entrega acima de 75 min tem efeito (−3,2 p.p.); pedido cancelado (−3,0 p.p.; IC −8,1 a +1,8) e tirar o
desconto de quem usa (−0,9 p.p.; IC −3,9 a +1,8) não têm efeito detectável.

**Leitura.** 87% da perda vem de sinais de comportamento, que mostram **quem** sai mas não **por quê**. Atribuição não
é causa. Para saber o porquê, é preciso perguntar (ver a pesquisa curta no [plano de ação](plano-de-acao.md)).

## 12 · Simulador de campanhas

**Pergunta.** Quando uma campanha se paga?

**Técnica.** Resultado = margem das voltas a mais − custo do contato − custo do cupom (inclusive o cupom dado a quem
voltaria sozinho). Ponto de equilíbrio por segmento e tamanho do teste com grupo de controle.

**Resultado.** Contato sem cupom se paga com ~1,3 p.p. a mais de volta. O cupom de 15% gasta 62% do custo com quem
voltaria de qualquer jeito e só é plausível em Recuperáveis e Inativos. Um teste detecta 5 p.p. com a carteira atual,
mas não 2 p.p.

**Leitura.** O cupom em quem já volta é transferência de margem para o cliente. O contato é barato, e por isso o
plano ótimo (14) escolhe só contato.

## 13 · Previsão da carteira

Ver [previsoes.md](previsoes.md).

## 14 · Metas e projeção

**Pergunta.** Que meta perseguir e quão perto estamos?

**Técnica.** Termômetro mensal de 4 indicadores (captação, positivação, retenção, recuperação); projeção de 3 meses
por grupo com ETS; plano ótimo de campanha por programação linear (`scipy.optimize.linprog`, HiGHS); piso de
sustentação para a captação.

**Resultado.** Com R$ 1.000 por trimestre, o plano ótimo escolhe só contato, sem cupom, em todos os segmentos menos
Novos clientes, e rende R$ 471 de resultado com ~134 voltas a mais. As metas que saem do plano:

| Indicador | Meta | Último mês | Situação |
|---|---:|---:|---|
| Captação (novos/mês) | 203 (piso de sustentação) | 163 (nov) | abaixo: a base encolhe |
| Positivação (2ª compra em 30 dias) | 19,6% | 15,3% (out) | abaixo |
| Retenção (comprou no mês e no anterior) | 31,7% | 34,6% (nov) | acima |
| Recuperação (voltas após 90 dias/mês) | 155 | 127 (nov) | abaixo |

**Leitura.** A meta sai de uma conta ("o que é possível com esta verba"), não do melhor mês. O problema não é reter
quem já compra (acima da meta); é captar e converter o novo.

## 15 · Cesta e cross-sell

**Pergunta.** O que oferecer junto, e para quem?

**Técnica.** Regras de associação com FP-Growth (mlxtend): suporte, confiança e lift, por produto e por categoria;
anexo de bebida e extra por segmento; produto da 1ª compra × volta.

**Resultado.** 1,58 produto por pedido; 40% dos pedidos têm 2 ou mais. Só 31% dos pedidos com prato levam bebida, e a
bebida sobe o ticket em R$ 13 (R$ 44,24 contra R$ 31,07). Entradas, porções e sobremesas saem em 1,9% dos pedidos. Em
categorias, quem leva Entradas leva Hambúrguer em 63% dos casos (lift 4,9). O produto da 1ª compra não muda a chance
de voltar (de 24% a 33% entre os mais pedidos, contra 28% na média), e levar bebida na 1ª compra também não.

**Leitura.** O cross-sell aqui é alavanca de **ticket**, não de retenção. A oferta certa é bebida junto com o prato,
nos segmentos de ticket baixo (Habituais da matriz de valor).

## 16 · Fidelidade e engajamento

**Pergunta.** Quanto vale identificar o cliente? Um programa de brinde se paga?

**Técnica.** Identificação por tipo de pedido e mês; valor de cada ponto percentual de identificação; simulador do
cartão progressivo (a cada N pedidos, um brinde) sobre a distribuição real de frequência dos identificados.

**Resultado.** Ficha/senha (24.869 pedidos em 12 meses) e salão (17.901) têm 0% de identificação; entrega tem 58%.
Cada ponto percentual a mais de identificação traria ~484 pedidos, ~172 clientes e ~R$ 15 mil de receita endereçável
por ano. O cartão com sobremesa a cada 5 pedidos empata com 3,3% a mais de frequência; com +10%, rende ~R$ 9,1 mil
por ano.

**Leitura.** O maior ganho do programa não é a frequência, é a identificação: hoje a carteira não enxerga 62% dos
pedidos. Sem identificação não há RFV, régua nem campanha.
