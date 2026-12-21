# Clientes: RFV, cohort e matriz de risco

Análise da carteira de clientes de uma rede de churrasco com delivery: quem compra, quem volta, quem está indo embora,
quanto isso custa, por quê, quais campanhas se pagam, que meta perseguir, o que oferecer junto e quanto vale
identificar o cliente. Python para a estatística, os modelos e a otimização; Power BI para a leitura.

A base é real e foi mascarada: empresa ("Churras Brasa"), lojas, clientes, documentos, valores e datas trocados (ver
[Dados](#dados)). As regras de negócio ficam num arquivo de configuração; trocando os números, o mesmo método serve a
outro negócio de recompra.

![Capa do relatório](docs/img/telas/00_capa.png)

## O que o projeto responde

| Pergunta | Onde | Como |
|---|---|---|
| Quem são e quanto valem os clientes? | RFV | notas de recência e frequência pelas faixas do negócio (não por quintil), 13 segmentos |
| Eles voltam? | Cohort, sobrevivência | retenção por safra em clientes e em receita; tempo até voltar (Kaplan-Meier) |
| O cliente novo vai virar recorrente? | Novos clientes | chance da segunda compra pelo tempo de silêncio; permanência no 1º ano |
| Quem vai embora e quanto isso custa? | Matriz de risco | probabilidade de abandono em 90 dias × valor em jogo, com o motivo por cliente |
| Por que se perde? | Perdas e causas | perda esperada repartida por causa (SHAP) e testada causa a causa |
| Vale a pena fazer campanha? | Simulador | quanto a campanha precisa trazer para se pagar, com e sem cupom, e o desenho do teste |
| Como fica a carteira em 3, 6 e 12 meses? | Previsão | cadeia de Markov com entrada de novos, faixa de 80% e backtest |
| O desconto na entrada e a operação pesam? | Desconto, Operação | efeito do cupom de entrada e da entrega lenta na volta do cliente |
| Qual meta perseguir e quão perto estamos? | Metas | termômetro mensal, projeção de 3 meses (ETS) e meta tirada do plano ótimo de campanha (programação linear) |
| Onde o novo cliente se perde? | Novos, Migração | funil da 1ª compra ao campeão e trajetória da safra aos 3, 6 e 12 meses |
| O que oferecer junto, e a quem? | Cesta, Campanhas | regras de associação (mlxtend), anexo de bebida por segmento e matriz frequência × ticket |
| Vale um programa de fidelidade? | Fidelidade | valor de identificar o cliente e simulador do brinde progressivo com o ponto de empate |

## Documentação

| Documento | O que traz |
|---|---|
| [Proposta](docs/proposta.md) | o problema, o que se entrega e como aplicar o case a outro negócio |
| [Premissas](docs/premissas.md) | cada decisão e hipótese do config, de onde veio e a sensibilidade das principais |
| [Análises](docs/analises.md) | uma seção por notebook: pergunta, técnica, resultado e leitura de negócio |
| [Previsões](docs/previsoes.md) | os cinco modelos que olham para frente, como foram validados e até onde valem |
| [Plano de ação](docs/plano-de-acao.md) | oito ações em ordem de prioridade, com evidência, público, indicador e teste |
| [Dicionário](docs/dicionario.md) | régua, segmentos, quadrantes, medidas, tabelas e relacionamentos (gerado do modelo) |
| [Escopo](docs/escopo.md) | o histórico do projeto, fase a fase |

## Telas

O relatório tem 14 telas em HTML dentro do Power BI (visual HTML Content), com navegação, filtros por clique e um
quadro "Entenda" em cada uma. O Python grava o que é estatístico e o HTML desenha.

| | |
|---|---|
| ![RFV](docs/img/telas/01_rfv.png) **RFV**: segmentos, grade R × F e evolução em 24 meses | ![Cohort](docs/img/telas/02_cohort.png) **Cohort**: retenção por safra, por loja, em clientes e receita |
| ![Novos](docs/img/telas/03_novos.png) **Novos clientes**: janela da segunda compra e permanência | ![Risco](docs/img/telas/04_risco.png) **Matriz de risco**: perda esperada por célula, plano de ação e lista priorizada |
| ![Perdas](docs/img/telas/05_perdas.png) **Perdas e causas**: quanto pesa cada causa e o que foi testado | ![Campanhas](docs/img/telas/06_campanhas.png) **Simulador de campanhas**: ponto de equilíbrio por segmento |
| ![Previsão](docs/img/telas/07_previsao.png) **Previsão da carteira**: base ativa e receita com e sem campanha | ![Desconto](docs/img/telas/08_desconto.png) **Desconto na entrada**: o cliente que entra com cupom rende menos |
| ![Operação](docs/img/telas/09_operacao.png) **Operação e abandono**: tempo de entrega, gargalos e efeito na volta | ![Migração](docs/img/telas/10_migracao.png) **Migração**: fluxo entre segmentos de um trimestre para o outro |
| ![Metas](docs/img/telas/11_metas.png) **Metas**: velocímetros do mês, projeção de 3 meses por grupo e plano ótimo | ![Cesta](docs/img/telas/12_cesta.png) **Cesta e cross-sell**: o que sai junto, anexo por segmento e 1ª compra dos novos |
| ![Fidelidade](docs/img/telas/13_fidelidade.png) **Fidelidade e engajamento**: onde falta identificação e quando o brinde se paga | ![Funil](docs/img/telas/14_funil.png) **Funil de positivação** (Novos): da 1ª compra ao campeão |
| ![Matriz de valor](docs/img/telas/15_matriz_valor.png) **Matriz de valor** (Campanhas): frequência × ticket com 4 políticas | ![Trajetória](docs/img/telas/16_trajetoria.png) **Trajetória dos novos** (Migração): sankey aos 3, 6 e 12 meses |

A aba **Dicionário** traz o painel *Como foi feito* (cada análise com a pergunta, a técnica, as bibliotecas e a
validação), os perfis e campanhas de cada segmento e o dicionário do modelo.

## Achados

Os valores estão na escala da base mascarada (multiplicados por um fator); proporções e efeitos valem.

- **A carteira identificada é pequena e está encolhendo, em parte por captura.** Só 19,8% dos pedidos têm cliente
  identificado, e essa fração caiu de 25% para 14% ao longo do período. Uma parte da "perda" de clientes é perda de
  identificação, não de cliente.
- **A primeira compra não diz se o cliente vai voltar** (AUC 0,51). O que diz é o tempo de silêncio: 28% de chance de
  segunda compra logo depois da primeira, 20% com 7 dias sem voltar, 11% com 30. Quem faz a segunda compra fica 167
  dias ativo no primeiro ano; quem não faz, 90.
- **746 clientes recorrentes somam R$ 69,2 mil de perda esperada em 12 meses**, e os 20% maiores concentram 42%. O
  modelo de abandono (média do MBG/NBD com boosting monotônico) tem AUC de 0,73 a 0,79 em quatro datas de posição.
- **87% da perda vem de sinais de comportamento** (queda de frequência, silêncio), que mostram quem está saindo mas
  não por quê. A única causa operacional com efeito confirmado dentro do mesmo cliente é a **entrega acima de 75
  minutos: −3,2 p.p. na chance de voltar**. Cancelamento e tirar o desconto de quem usa não têm efeito detectável.
- **O cliente que entra com cupom rende R$ 48 a menos em 12 meses** (ponderação por propensão).
- **Campanha sem cupom se paga com ~1,3 p.p. a mais de volta.** O cupom de 15% gasta 62% do custo com quem voltaria de
  qualquer jeito e só é plausível em Recuperáveis e Inativos. Um teste com grupo de controle detecta 5 p.p. com a
  carteira atual, mas não 2 p.p.
- **Em 12 meses, contato sem cupom deixa ~260 ativos e ~R$ 15 mil a mais** que não fazer nada; com cupom na
  recuperação, ~560 ativos, mas o resultado fica negativo no cenário de piso.
- **Só 42% dos novos fazem a 2ª compra, e 71% estão inativos aos 3 meses.** Quem entra sem cupom chega aos 3 meses
  mais fiel (7,4% contra 5,9%). Depois de formado, o hábito segura: quem é fiel aos 6 meses continua aos 12 em 52%.
- **A meta ideal sai de uma conta, não do melhor mês.** O plano ótimo (linprog) gasta o orçamento do trimestre só em
  contato, sem cupom, e diz quantas voltas a mais são possíveis; a meta de captação é o piso que repõe as saídas.
  A projeção ETS não ganha da média simples dos 3 últimos meses (erro de ~25% nos dois): vale pela faixa.
- **A cesta é enxuta (1,58 produto por pedido) e o produto da 1ª compra não muda a volta.** Só 31% dos pedidos com
  prato levam bebida, que sobe o ticket em R$ 13; entrada, porção e sobremesa saem em 1,9%. O cross-sell é ticket.
- **Salão e ficha são 62% dos pedidos e têm 0% de identificação.** Cada ponto a mais traria ~170 clientes por ano à
  base contatável. Um cartão com sobremesa a cada 5 pedidos empata com 3,3% a mais de frequência.

## Regras de negócio parametrizadas

Tudo o que é decisão do negócio fica em [`config/negocio.toml`](config/negocio.toml), a fonte única do Python e do
Power BI:

```toml
[rfv]
recencia_ate = [7, 14, 21, 30, 90]   # dias sem comprar para as notas 5, 4, 3, 2, 1; acima de 90 sai da base ativa
recuperavel_ate = 180                # de 91 a 180 dias: "Recuperáveis"; acima, "Inativos"
frequencia_minima = [13, 9, 5, 2, 1] # dias com compra em 12 meses para as notas 5..1

[risco]
horizonte = 90                       # abandono = não comprar nos 90 dias seguintes

[campanha]                           # hipóteses (a base não tem histórico de campanha nem margem)
margem = 0.30
custo_contato = 0.15
desconto = 0.15

[metas]                              # orçamento do plano ótimo; 0 = meta calculada
orcamento = 1000.0

[cesta]                              # o que é prato, bebida e extra; suporte mínimo das regras
suporte_min = 0.003

[fidelidade]                         # brinde a cada N pedidos, custo do brinde, uplift, meta de identificação
a_cada = 5
```

Os **perfis dos segmentos** (quem são, o que representam, campanha, oferta, canal e meta) e as **políticas de
engajamento** também ficam no arquivo, como texto de negócio, e aparecem nas telas e no dicionário.

**Por que faixas e não quintis.** O quintil dá nota 5 aos 20% mais recentes, seja qual for o ciclo de compra; numa
base fraca, um cliente com 40 dias sem comprar pode sair "ótimo". As faixas dizem o que é bom para este negócio
(recompra semanal a mensal) e são validadas pela chance de voltar em cada faixa (notebook 02, seção "Os cortes fazem
sentido?"). O quintil fica como comparação.

**Para usar em outro negócio** (farmácia, pet shop, academia, assinatura, distribuidor): ajuste as faixas ao ciclo de
recompra, o horizonte do abandono ao tempo em que o cliente "esquece" a marca e as hipóteses de campanha ao seu custo
e margem; rode o pipeline e o Power BI acompanha. O método de calibrar os cortes está em `rfv.validar_cortes`.

## Análises

| # | Notebook | O que faz | Bibliotecas |
|---|---|---|---|
| 01 | [Conhecendo a base](notebooks/01_conhecendo_a_base.ipynb) | perfil, identificação por canal, limitações | pandas, duckdb |
| 02 | [RFV](notebooks/02_rfv.ipynb) | notas por faixa, segmentos, validação dos cortes, comparação com K-Means | pandas, scikit-learn |
| 03 | [Cohort](notebooks/03_cohort.ipynb) | retenção por safra em clientes e receita, LTV acumulado | pandas, seaborn |
| 04 | [Sobrevivência](notebooks/04_sobrevivencia.ipynb) | tempo até voltar por segmento e loja, modelo de Cox | lifelines |
| 05 | [CLV](notebooks/05_clv.ipynb) | chance de estar ativo e compras futuras (MBG/NBD), valor por compra (Gamma-Gamma) | pymc-marketing |
| 06 | [Migração](notebooks/06_migracao.ipynb) | transição entre segmentos (Markov) e projeção do mix | numpy |
| 07 | [Desconto na entrada](notebooks/07_desconto_na_entrada.ipynb) | efeito do cupom da 1ª compra, com ponderação por propensão | scikit-learn |
| 08 | [Operação e abandono](notebooks/08_operacao_e_abandono.ipynb) | entrega lenta e cancelamento → volta, com efeito fixo por cliente | pandas |
| 09 | [Matriz de risco](notebooks/09_matriz_de_risco.ipynb) | abandono × valor em 5 × 5, motivo por cliente, ação por célula | scikit-learn, shap |
| 10 | [Novos clientes](notebooks/10_novos_clientes.ipynb) | positivação e permanência dos novos | lifelines, scikit-learn |
| 11 | [Perdas e causas](notebooks/11_perdas_e_causas.ipynb) | perda esperada por causa (valores SHAP do 09) e teste de cada causa | pandas, numpy |
| 12 | [Simulador de campanhas](notebooks/12_simulador_de_campanhas.ipynb) | ponto de equilíbrio, uplift, tamanho do teste | scipy, numpy |
| 13 | [Previsão da carteira](notebooks/13_previsao_da_carteira.ipynb) | base ativa e receita em 3, 6 e 12 meses, backtest | numpy, pandas |
| 14 | [Metas e projeção](notebooks/14_metas_e_projecao.ipynb) | termômetro, projeção ETS com backtest, plano ótimo e metas | statsmodels, scipy |
| 15 | [Cesta e cross-sell](notebooks/15_cesta_e_cross_sell.ipynb) | regras de associação, anexo por segmento, 1ª compra dos novos | mlxtend |
| 16 | [Fidelidade e engajamento](notebooks/16_fidelidade_e_engajamento.ipynb) | valor da identificação, simulador do brinde progressivo | pandas, numpy |

Os notebooks chamam funções de [`src/clientes/`](src/clientes) (um módulo por análise) e comentam o resultado; os
testes em [`testes/`](testes) cobrem as funções, os modelos e a coerência entre as telas.

**Divisão de trabalho com o Power BI:** o Python calcula o que é estatístico (CLV, sobrevivência, Markov, SHAP,
previsão) e grava parquet; o DAX calcula o que muda com o filtro (RFV na data escolhida, cohort, recortes). Toda
tabela, coluna e medida do modelo tem descrição em português, e a Home traz o dicionário.

## Como rodar

Requer Python 3.13 e [uv](https://docs.astral.sh/uv/). Para o relatório, Power BI Desktop (o visual HTML Content vem
do AppSource ao abrir).

```bash
uv sync                                        # ambiente com as versões do uv.lock
uv run jupyter lab                             # notebooks
uv run pytest                                  # testes

cd src && uv run python -m clientes.exportar   # recalcula as tabelas do Power BI (saida/powerbi)
```

Para abrir o relatório, aponte o parâmetro de pasta para o seu clone e abra o `.pbip`:

```bash
uv run python tools/apontar_pasta.py
# abrir powerbi/Clientes RFV Cohort Risco.pbip e atualizar
```

Depois de mudar `config/negocio.toml`, rode o `clientes.exportar` de novo e atualize o relatório no Desktop: as
tabelas e as páginas nativas leem os parquet de `saida/powerbi`. As telas HTML trazem um retrato dos dados embutido nas
medidas, montado por um gerador interno que não faz parte deste repositório; o código de cada tela está em
`tools/html` para leitura. A Home do modelo se regenera com:

```bash
uv run python -X utf8 tools/glossario.py --apply
```

## Dados

Base real de uma rede de food service com 4 lojas numa cidade, 26 meses de pedidos. Antes de entrar aqui ela passou
por uma máscara que roda fora deste repositório:

- empresa e lojas com nomes fictícios; cidade fora;
- clientes com código novo, nome fictício (Fulano, Beltrano, Cicrano… + sobrenome comum) e CPF com dígito verificador
  inválido de propósito; não existe tabela de correspondência;
- datas deslocadas por um número fixo de semanas (mantém dia da semana, sazonalidade e intervalos);
- valores multiplicados por um fator fixo, com ruído por pedido;
- itens com os nomes de produto e categoria já mascarados no case de origem, valor com o mesmo fator e ruído do
  pedido, sem foto; clima resumido em condição (ensolarado, nublado, garoa, chuvoso) e sensação relativa (frio, ameno,
  quente), sem temperatura.

Arquivos em [`dados/`](dados) (parquet): `pedidos`, `itens`, `status` (tempos e situação da entrega), `clientes`,
`lojas`, `clima`.

## Limitações

- Só ~20% dos pedidos identificam o cliente, quase todos de entrega por plataforma; o salão fica sub-representado e o
  abandono aparente é maior que o real.
- Não há histórico de campanha nem margem: o simulador trabalha com hipóteses explícitas e mostra piso e teto.
- A previsão de 3 meses errou 18% no backtest; serve para comparar cenários, não como meta. A projeção de receita da
  tela Metas não supera a média simples: vale pela faixa de 80%.
- Uplift de campanha e de fidelidade são hipóteses: o que o case entrega é o ponto de empate a testar com grupo de
  controle. NPS fica para quando houver fonte.
- A tela de risco conta cada cliente pela causa principal (silêncio lidera); a de perdas reparte a perda de cada
  cliente entre as causas (queda de frequência lidera). As duas leituras são coerentes e respondem perguntas
  diferentes.
- Valores e calendário absolutos não são os reais.

## Estrutura

```
config/negocio.toml   regras de negócio e hipóteses
dados/                base mascarada (parquet)
notebooks/            01..16
src/clientes/         funções; telas.py prepara os dados das telas HTML
testes/               pytest
saida/powerbi/        tabelas e dados das telas que o Power BI lê
powerbi/              PBIP (relatório e modelo semântico)
tools/                Home do modelo (glossario.py), código das telas HTML (tools/html), apontar_pasta.py
docs/                 proposta, premissas, análises, previsões, plano de ação, dicionário, escopo, imagens
```

## Autor

Alessandro Ferreira · DiFerry Consultoria · [consultoriarj.com.br](https://www.consultoriarj.com.br) ·
[LinkedIn](https://www.linkedin.com/in/sandrodiferry)

Código sob licença MIT ([LICENSE](LICENSE)). A base mascarada acompanha o repositório para estudo e reprodução das
análises.
