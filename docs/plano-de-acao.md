# Plano de ação

O que fazer com as análises, em ordem de prioridade. Cada ação traz a evidência que a sustenta, o público, o custo, o
indicador e como saber se funcionou. Os valores em R$ estão na escala da base mascarada; as hipóteses de custo e
uplift estão em [premissas.md](premissas.md).

## Resumo

| # | Ação | Por quê (evidência) | Público | Indicador |
|---|---|---|---|---|
| 1 | Identificar o cliente no salão, na ficha e no balcão | 62% dos pedidos não têm cliente; 1 p.p. ≈ 172 clientes/ano | todo pedido presencial | % de pedidos identificados |
| 2 | Régua da 2ª compra na primeira semana | só 42% voltam; a chance cai de 28% para 11% em 30 dias | novos e promissores | positivação em 30 dias |
| 3 | Retenção pela matriz de risco | R$ 69 mil de perda esperada em 746 clientes | recorrentes ativos | volta em 90 dias; perda evitada |
| 4 | Contato sem cupom no lugar do cupom | contato empata com ~1,3 p.p.; cupom precisa de 9 a 90 p.p. | todos os segmentos | resultado da campanha |
| 5 | Entrega abaixo de 75 minutos | −3,2 p.p. na volta, único efeito operacional confirmado | operação das lojas | % de entregas acima de 75 min |
| 6 | Bebida junto com o prato | anexo de 31%; bebida sobe o ticket em R$ 13 | Habituais de ticket baixo | anexo de bebida; ticket |
| 7 | Cupom de entrada condicionado | quem entra com cupom rende −R$ 48 em 12 meses | aquisição | receita dos novos em 12 meses |
| 8 | Perguntar o motivo | 87% da perda é comportamento sem causa conhecida | em risco, não pode perder, novos | taxa de resposta; motivos |

---

## 1. Identificar o cliente no salão, na ficha e no balcão

**Evidência.** Ficha/senha e salão somam 62% dos pedidos e têm 0% de identificação. A identificação geral caiu de 25%
para 14% no período, e a carteira encolhe em parte porque deixa de enxergar clientes. Cada ponto percentual a mais
traria ~484 pedidos, ~172 clientes e ~R$ 15 mil de receita endereçável por ano.

**Ação.** Cartão fidelidade com troca explícita: CPF ou celular no pedido em troca de um ponto; a cada 5 pontos, uma
sobremesa (custo de R$ 4 para a casa).

**Custo e empate.** O cartão empata com 3,3% a mais de frequência de quem entra. Com +10%, rende ~R$ 9,1 mil por ano;
com +5%, ~R$ 2,3 mil. Com café no lugar da sobremesa, o empate cai para 1,3%.

**Meta.** 30% dos pedidos presenciais identificados (`[fidelidade] meta_identificacao`).

**Como medir.** Piloto em uma loja por 3 meses, com outra loja de perfil parecido como controle. Comparar a
identificação e a frequência dos identificados nas duas.

## 2. Régua da 2ª compra na primeira semana

**Evidência.** Só 42% dos novos fazem a 2ª compra, e 71% estão inativos aos 3 meses. A 1ª compra não diz quem vai
voltar (AUC 0,51); o tempo de silêncio diz: 28% no dia da compra, 20% com 7 dias, 11% com 30. Quem faz a 2ª compra
fica 167 dias ativo no 1º ano; quem não faz, 90.

**Ação.**

| Momento | Mensagem | Oferta |
|---|---|---|
| No pedido | agradecimento e pedido de identificação (WhatsApp) | — |
| Dia 3 a 5 | lembrete com o prato que pediu | bebida cortesia na 2ª compra, válida por 14 dias |
| Dia 14 | pesquisa curta (3 perguntas) | cupom na próxima compra, só para quem responde |
| Dia 30 | último contato | — |

A mensagem é a mesma para todos: não há perfil que separe quem volta. O que muda é o momento.

**Meta.** Positivação de 19,6% (meta do plano ótimo) contra 15,3% no último mês fechado.

**Como medir.** Sortear 20% dos novos para não receber a régua (controle) e comparar a 2ª compra em 30 dias.

## 3. Retenção pela matriz de risco

**Evidência.** 746 clientes recorrentes ativos somam R$ 69,2 mil de perda esperada em 12 meses (um piso: o modelo fica
~10 p.p. abaixo do abandono real). Os 20% maiores concentram 42%.

**Ação.** Seguir a lista priorizada da tela Matriz de risco, que já vem ordenada por perda esperada e com o motivo de
cada cliente:

| Ação | Clientes | Perda esperada | Quem executa |
|---|---:|---:|---|
| 1 · contato pessoal e oferta sob medida | 16 | R$ 4,3 mil | gerente da loja, por telefone ou WhatsApp pessoal |
| 2 · régua automática com benefício | 115 | R$ 10,9 mil | disparo automático |
| 3 · acompanhar de perto a próxima compra | 66 | R$ 11,9 mil | alerta se passar do intervalo habitual |
| 4 · lembrete automático, sem custo | 289 | R$ 17,8 mil | disparo automático |
| 5 · manter: relacionamento sem cupom | 217 | R$ 22,1 mil | conteúdo, novidade, prova de lançamento |
| 6 · sem ação | 43 | R$ 2,4 mil | — |

A maior perda está na ação 5: clientes de valor alto e risco ainda baixo. Eles não pedem cupom, pedem atenção.

**Rotina.** Atualizar a lista toda semana; os 16 da ação 1 são a agenda do gerente.

**Como medir.** Volta em 90 dias e perda evitada, com uma parte da lista sorteada como controle.

## 4. Contato sem cupom no lugar do cupom

**Evidência.** Com margem de 30% e R$ 0,15 por contato, o contato sem cupom se paga com ~1,3 p.p. a mais de volta. O
cupom de 15% gasta 62% do custo com quem voltaria de qualquer jeito, e o uplift de empate vai de 8,8 p.p. (Inativos)
a mais de 90 p.p. (Campeões). O plano ótimo com R$ 1.000 por trimestre escolhe só contato, em todos os segmentos menos
Novos clientes, e rende R$ 471 com ~134 voltas a mais.

**Ação.**

- Contato sem cupom em todos os segmentos, com o texto de cada perfil (ver [dicionário](dicionario.md#segmentos)).
- Campeões e Leais: reconhecer, nunca dar desconto.
- Cupom só em teste, em Recuperáveis e Inativos.

**Como medir.** Teste com grupo de controle. Com a carteira atual, um teste detecta 5 p.p. de diferença, mas não 2
p.p.: o primeiro teste deve ser de cupom em Recuperáveis, onde o efeito esperado é maior.

## 5. Entrega abaixo de 75 minutos

**Evidência.** Comparando o mesmo cliente com e sem atraso, entrega acima de 75 minutos reduz a chance de voltar em
3,2 p.p. (IC de −4,9 a −1,8). É a única causa operacional com efeito confirmado. Cancelamento e tirar o desconto de
quem usa não têm efeito detectável.

**Ação.** Acompanhar o percentual de entregas acima de 75 minutos por loja e período da semana (tela Operação) e
priorizar os turnos com mais atraso. Cliente que teve atraso entra na régua com um pedido de desculpas no dia seguinte.

**Valor.** ~43 voltas e R$ 1.690 por ano na escala da base. É pouco em R$, mas o custo de agir é baixo e o efeito é
causal.

## 6. Bebida junto com o prato

**Evidência.** 1,58 produto por pedido. Só 31% dos pedidos com prato levam bebida, e a bebida sobe o ticket em R$ 13.
Entradas, porções e sobremesas saem em 1,9% dos pedidos. O produto da 1ª compra não muda a chance de voltar: o
cross-sell aqui é alavanca de ticket, não de retenção.

**Ação.**

- Combo prato + bebida em destaque no cardápio digital e na plataforma.
- Foco nos **Habituais** da matriz de valor (210 clientes com frequência alta e ticket abaixo de R$ 35): vêm sempre,
  mas gastam pouco por vez.
- Pares com lift alto (ver tela Cesta) viram sugestão automática no pedido.

**Meta.** Subir o anexo de bebida de 31% para 35% nos pedidos com prato.

## 7. Cupom de entrada condicionado

**Evidência.** Quem entra com cupom rende R$ 48 a menos em 12 meses (ponderação por propensão; IC de −R$ 77 a −R$ 24)
e volta mais devagar (HR 0,87). Quem entra sem cupom chega aos 3 meses mais fiel (7,4% contra 5,9%).

**Ação.** Manter o cupom de aquisição onde a plataforma exige, mas condicionar o benefício seguinte à identificação
ou à 2ª compra em até 14 dias. O cupom passa a comprar o cliente, não só o pedido.

## 8. Perguntar o motivo

**Evidência.** 87% da perda esperada vem de sinais de comportamento (queda de frequência, silêncio), que mostram quem
sai mas não por quê. A base não tem NPS nem motivo.

**Ação.** Pesquisa de 2 a 3 perguntas no WhatsApp, em troca de um benefício na próxima compra, para Em risco, Não pode
perder e novos no dia 14. Os motivos entram como nova variável no modelo de risco.

**Próxima fonte.** NPS, quando houver.

---

## Políticas por quadrante da matriz de valor

| Quadrante | Clientes | Valor em 12 meses | Política |
|---|---:|---:|---|
| Estrelas (frequência e ticket altos) | 230 | R$ 127,8 mil (56%) | reconhecimento e exclusividade; proteger do concorrente, sem desconto |
| Habituais (frequência alta, ticket baixo) | 210 | R$ 73,2 mil (32%) | subir o ticket: combos, bebida e sobremesa junto |
| Ocasionais de valor (frequência baixa, ticket alto) | 143 | R$ 17,5 mil (8%) | trazer mais vezes: lembrete no intervalo típico |
| Esporádicos (frequência e ticket baixos) | 163 | R$ 11,2 mil (5%) | custo mínimo: régua automática |

## Rotina mensal (tela Metas)

| Indicador | Meta | Último mês | O que fazer se ficar abaixo |
|---|---:|---:|---|
| Captação (novos/mês) | 203 | 163 | a base encolhe: rever aquisição e identificação (ações 1 e 7) |
| Positivação | 19,6% | 15,3% | rever a régua da 2ª compra (ação 2) |
| Retenção | 31,7% | 34,6% | acima da meta: manter |
| Recuperação (voltas/mês) | 155 | 127 | rodar a campanha de Recuperáveis (ação 4) |

A meta de captação é o piso de sustentação: quantos novos por mês repõem as saídas sem a base encolher. As outras saem
do plano ótimo. Se o negócio fixar uma meta, ela vai em `[metas]` no config e vence a calculada.

## Calendário sugerido

| Quando | O quê |
|---|---|
| Semana 1 | lista da matriz de risco para os gerentes (ação 3); régua da 2ª compra no ar com grupo de controle (ação 2) |
| Mês 1 | piloto do cartão fidelidade em uma loja (ação 1); combo prato + bebida no cardápio (ação 6) |
| Mês 1 a 3 | teste de cupom em Recuperáveis com controle (ação 4); acompanhamento da entrega por turno (ação 5) |
| Mês 3 | ler os testes e trocar as hipóteses do config pelos uplifts medidos; recalcular plano e metas |
| Todo mês | termômetro de metas; lista de risco atualizada |

## O que não fazer

- **Cupom generalizado.** Gasta margem com quem voltaria de qualquer jeito.
- **Desconto para Campeões e Leais.** Eles já voltam em 85% a 95% dos casos; o desconto só reduz a margem.
- **Meta pelo melhor mês.** O melhor mês tem sazonalidade e sorte; a meta do plano ótimo é a que o orçamento sustenta.
- **Concluir causa pela atribuição.** O SHAP diz o que pesou na nota de risco, não o que fez o cliente sair.
