# Premissas

Toda conclusão do case depende de três tipos de número:

- **Dado:** vem da base (chance natural de voltar, ticket, valor de uma volta, frequência).
- **Decisão de negócio:** escolhida pelo negócio e validada nos dados (cortes do RFV, horizonte do abandono).
- **Hipótese:** a base não tem como medir (margem, custo de contato, uplift de campanha, custo do brinde). Fica
  explícita, tem sensibilidade calculada e vira algo a testar.

Todas as decisões e hipóteses ficam em [`config/negocio.toml`](../config/negocio.toml). Os valores em R$ estão na escala
da base mascarada.

## Sobre a base

| Premissa | Situação | Consequência |
|---|---|---|
| A base mascarada preserva o comportamento real | Datas deslocadas em semanas inteiras (mantém dia da semana e sazonalidade); valores × fator fixo com ruído de ~4% por pedido | Proporções, intervalos, efeitos e rankings valem; o R$ absoluto não |
| O cliente é quem se identifica no pedido | Só ~20% dos pedidos têm cliente, quase todos de entrega por plataforma; salão e ficha têm 0% | Toda análise de cliente vale para esse recorte. O abandono aparente é maior que o real |
| A identificação é estável no tempo | **Não é:** caiu de 25% para 14% dos pedidos no período | Parte da "perda" de clientes é perda de captura. A previsão compara cenários, não o nível |
| Canal de aquisição comparável | 99% dos clientes identificados entram pelo iFood | Não há base para comparar canais de entrada |
| Data de posição | 30/11/2023 no calendário publicado | Risco, CLV e efeitos são calculados nessa data. Para outra data, rode o exportador com outra posição |

## Decisões de negócio

### Cortes do RFV (`[rfv]`)

| Parâmetro | Valor | Por quê |
|---|---|---|
| `recencia_ate` | 7, 14, 21, 30, 90 dias (notas 5 a 1) | Metade das recompras acontece em até 12 dias. Acima de 90 dias o cliente sai da base ativa |
| `frequencia_minima` | 13, 9, 5, 2, 1 dias com compra em 12 meses | De quinzenal ou mais (13+) a uma compra |
| `recuperavel_ate` | 180 dias | De 91 a 180 dias o cliente ainda volta em ~13% dos casos ("Recuperáveis"); acima disso, "Inativos" |
| `janela` | 365 dias | Frequência e valor contam os últimos 12 meses |

**Por que faixas e não quintis.** O quintil dá nota 5 aos 20% mais recentes, seja qual for o ciclo. Numa base fraca,
40 dias sem comprar pode sair "ótimo". A faixa diz o que é bom para este negócio e é validada pela chance de voltar
em cada faixa (notebook 02, "Os cortes fazem sentido?"). O quintil e o K-Means ficam como comparação.

**Se estiver errado:** cortes curtos demais jogam bons clientes para "Em risco" e geram campanha desnecessária;
cortes longos demais atrasam o alerta. O teste é a curva de volta por faixa: ela precisa cair de uma nota para a
seguinte.

### Abandono (`[risco]`)

| Parâmetro | Valor | Por quê |
|---|---|---|
| `horizonte` | 90 dias | Abandono = cliente recorrente ativo que não compra nos 90 dias seguintes. É o prazo que a ação de retenção usa |
| `compras_minimas` | 2 | Quem comprou uma vez está na régua de 2ª compra (tela Novos), não na matriz de risco |

A regra do percentil 90 do intervalo de cada cliente, pensada no início, foi trocada pelo horizonte fixo: uma regra
individual muda o alvo de cliente para cliente e não conversa com a campanha.

### Regra de ação da matriz de risco

O custo da ação acompanha o valor do cliente; a urgência acompanha o risco (`risco.acao`):

| Risco de abandono | Valor alto (quintis 4 e 5) | Valor médio (2 e 3) | Valor baixo (1) |
|---|---|---|---|
| ≥ 60% | 1 · contato pessoal e oferta sob medida | 2 · régua automática com benefício | 4 · lembrete automático |
| 40% a 60% | 3 · acompanhar de perto a próxima compra | 4 · lembrete automático | 4 · lembrete automático |
| < 40% | 5 · manter: relacionamento sem cupom | 6 · sem ação | 6 · sem ação |

### Matriz de valor (`[quadrantes]`)

Ponto médio = mediana de frequência (4 dias com compra) e de ticket (R$ 35,12) dos ativos com 2 ou mais compras. A
mediana divide a base em metades comparáveis e não se move com clientes extremos.

## Hipóteses

### Campanha (`[campanha]`)

| Hipótese | Valor | Origem |
|---|---|---|
| `margem` | 30% da receita | margem de contribuição típica de food service; a base não tem custo |
| `custo_contato` | R$ 0,15 por cliente | disparo de mensagem; escala da base |
| `desconto` | 15% do ticket, uma compra | cupom de recuperação comum no setor |
| `uplift_contato` | +2 p.p. de volta em 90 dias | cenário base, a medir com grupo de controle |
| `uplift_cupom` | +5 p.p. | cenário base, a medir com grupo de controle |

O "valor de uma volta" tem duas versões. O **piso** conta só a compra da volta. O **teto** conta 12 meses de quem
volta, o que inclui o perfil de quem já ia voltar. A decisão boa é a que se sustenta no piso.

**Sensibilidade: uplift necessário para o contato sem cupom se pagar (p.p., mediana dos segmentos, valor piso)**

| Margem \ custo por contato | R$ 0,15 | R$ 0,50 |
|---|---:|---:|
| 20% | 1,9 | 6,3 |
| 30% | **1,3** | 4,2 |
| 40% | 1,0 | 3,2 |

Com as hipóteses do config, o contato se paga com ~1,3 p.p., abaixo dos 2 p.p. assumidos. A folga some se o contato
custar R$ 0,50 ou a margem for menor que 20%.

**O cupom não se paga no piso em nenhum segmento.** Com 15% de desconto e margem de 30%, o uplift de empate vai de
8,8 p.p. (Inativos) e 12,7 p.p. (Recuperáveis) a mais de 90 p.p. (Campeões e Leais, que voltariam de qualquer jeito),
contra 5 p.p. assumidos. O cupom só fica plausível em Recuperáveis e Inativos, e mesmo assim precisa de teste.

### Orçamento e metas (`[metas]`)

| Hipótese | Valor | Efeito |
|---|---|---|
| `orcamento` | R$ 1.000 por trimestre | Limita o plano ótimo (programação linear). Com esse valor, o plano contata todos os segmentos menos Novos clientes, e só 4.100 dos 4.579 Inativos (a verba acaba) |
| `captacao`, `positivacao`, `retencao`, `recuperacao` | 0 | 0 = usar a meta calculada. Um valor fixo sobrescreve |

Precedência da meta: valor fixo do config → meta do plano ótimo (captação: piso de sustentação) → melhor trimestre
dos últimos 12 meses.

### Cesta (`[cesta]`)

| Parâmetro | Valor | Por quê |
|---|---|---|
| `pratos`, `bebidas`, `extras` | categorias da base | o prato puxa o pedido; bebida e extra são o que se oferece junto |
| `suporte_min` | 0,3% dos pedidos | um par precisa aparecer em ~200 pedidos para virar regra; abaixo disso é ruído |
| `pedidos_min` | 200 | segmento com menos pedidos com prato não define o anexo-alvo |

### Fidelidade (`[fidelidade]`)

| Hipótese | Valor | Origem |
|---|---|---|
| `a_cada` | 5 pedidos identificados por brinde | cartão de carimbo comum |
| `brindes` | café R$ 1,50, sobremesa R$ 4,00, chopp R$ 5,00 | **custo** para a casa, não preço de venda |
| `uplift` | +10% de frequência de quem entra | cenário base, a medir |
| `meta_identificacao` | 30% dos pedidos de salão, ficha e balcão | meta do programa |

**Sensibilidade: frequência a mais para o cartão empatar**

| Brinde \ a cada | 5 pedidos | 10 pedidos |
|---|---:|---:|
| Café (R$ 1,50) | 1,3% | 0,4% |
| Sobremesa (R$ 4,00) | **3,3%** | 1,1% |
| Chopp (R$ 5,00) | 4,1% | 1,4% |

Com sobremesa a cada 5 e +10% de frequência, o resultado é de ~R$ 9,1 mil por ano; com +5%, ~R$ 2,3 mil. O programa
se paga com folga em quase todos os cenários. A dúvida real é o uplift, e por isso a recomendação é piloto com
controle (ver [plano-de-acao.md](plano-de-acao.md)).

## O que precisa ser medido para trocar hipótese por dado

| Hipótese | Como medir | Tamanho necessário |
|---|---|---|
| Uplift de contato | Teste com grupo de controle sorteado no mesmo segmento | 5 p.p. cabe na carteira atual; 2 p.p. não (notebook 12) |
| Uplift do cupom | Mesmo desenho, só em Recuperáveis e Inativos | Idem |
| Margem e custo do brinde | Ficha técnica e custo de compra | — |
| Uplift da fidelidade | Piloto numa loja, outra como controle, 3 meses | Comparar frequência dos identificados |
| Identificação no salão | Contar pedidos com CPF ou celular antes e depois do piloto | — |
