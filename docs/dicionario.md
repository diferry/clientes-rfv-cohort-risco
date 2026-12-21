# Dicionário

> Gerado por `tools/glossario.py` a partir do modelo semântico (TMDL), de `config/negocio.toml` e dos dados da tela RFV. Não edite à mão: mude a descrição no modelo ou o texto no config e rode `py -3.13 -X utf8 tools/glossario.py --apply`.

Data de posição dos números: 30/11/2023. Valores na escala da base mascarada.

## Régua do RFV

| Nota | Recência (dias sem comprar, até) | Frequência (dias com compra em 12 meses, a partir de) |
|---|---|---|
| 5 | 7 | 13 |
| 4 | 14 | 9 |
| 3 | 21 | 5 |
| 2 | 30 | 2 |
| 1 | 90 | 1 |

Acima de 90 dias o cliente sai da base ativa: até 180 dias é **Recuperável**, acima disso **Inativo**. Por que faixas e não quintis: ver [premissas](premissas.md).

## Segmentos

| Segmento | Clientes | % da base ativa | % do valor | Recência média | Dias com compra | Ticket |
|---|---:|---:|---:|---:|---:|---:|
| Campeões | 41 | 3% | 18% | 3 | 25,2 | R$ 44,04 |
| Leais | 83 | 7% | 22% | 11 | 17,1 | R$ 39,87 |
| Fiéis em potencial | 139 | 11% | 9% | 7 | 4,1 | R$ 38,98 |
| Novos clientes | 47 | 4% | 1% | 4 | 1,0 | R$ 41,53 |
| Promissores | 53 | 4% | 1% | 11 | 1,0 | R$ 38,77 |
| Em atenção | 13 | 1% | 1% | 18 | 6,2 | R$ 34,26 |
| Hibernando | 59 | 5% | 1% | 17 | 1,8 | R$ 35,10 |
| Em risco | 140 | 11% | 17% | 50 | 7,9 | R$ 39,54 |
| Não pode perder | 38 | 3% | 13% | 52 | 19,9 | R$ 43,43 |
| Dormentes | 34 | 3% | 2% | 26 | 2,5 | R$ 46,33 |
| Perdidos | 598 | 48% | 15% | 58 | 1,6 | R$ 38,65 |
| Recuperáveis | 1.369 | fora | fora | 138 | 2,2 | · |
| Inativos | 4.579 | fora | fora | 476 | 0,5 | · |

### Perfil e campanha de cada segmento

**Campeões.** Compram toda semana e há poucos dias. O núcleo da receita recorrente: poucos clientes, ticket acima da média. São a referência do que é um bom cliente.

- Objetivo: Manter e ouvir; transformar em promotores da marca.
- Campanha: Reconhecer, não dar desconto. Brinde surpresa (sobremesa, chopp, café) a cada tantos pedidos; prova de lançamentos; convite para avaliar o cardápio.
- Canal: WhatsApp pessoal, assinado pela loja.
- Meta: Seguir Campeão no trimestre seguinte; frequência mantida.

**Leais.** Frequência alta e constante, com uma a duas semanas sem comprar. A maior fatia da receita da base ativa: é quem sustenta a operação no dia a dia.

- Objetivo: Subir para Campeões: encurtar o intervalo e aumentar o ticket.
- Campanha: Programa de pontos e combos para subir o ticket. Pontos em dobro nos dias de menor movimento; combo com bebida ou sobremesa (cross-sell).
- Canal: WhatsApp e canal próprio (site, cardápio digital).
- Meta: Ticket médio e dias entre compras.

**Fiéis em potencial.** Compraram há pouco e algumas vezes no ano. A esteira que forma os Leais de amanhã: muitos clientes, ticket na média.

- Objetivo: Transformar a recompra em hábito.
- Campanha: Incentivo para a próxima compra virar hábito. Benefício progressivo: na terceira compra do mês, frete grátis ou sobremesa.
- Canal: WhatsApp automático e canal próprio.
- Meta: Chegar a 5 dias com compra em 12 meses.

**Novos clientes.** Primeira compra há até uma semana. A porta de entrada da carteira; a maioria não faz a segunda compra.

- Objetivo: Garantir a segunda compra em até 30 dias, o momento decisivo.
- Campanha: Boas-vindas com convite para a segunda compra e pedido de identificação. Cupom de segunda compra válido por 14 dias, condicionado ao cadastro (celular ou WhatsApp).
- Canal: Mensagem no próprio pedido e WhatsApp.
- Meta: Positivação: segunda compra em até 30 dias.

**Promissores.** Uma compra, há uma a duas semanas. Novos que ainda não voltaram; a chance de voltar cai a cada semana de silêncio.

- Objetivo: Trazer de volta antes de completar 30 dias.
- Campanha: Lembrete com sugestão do prato que pediram. O prato da primeira compra com bebida cortesia.
- Canal: WhatsApp automático.
- Meta: Segunda compra em até 30 dias.

**Em atenção.** Ritmo médio e esfriando: duas a três semanas sem comprar. Clientes bons que começam a escorregar; recuperar agora custa pouco.

- Objetivo: Contato antes que caiam para Em risco.
- Campanha: Contato sem cupom, com novidades do cardápio. Novidade ou prato da estação, sem desconto.
- Canal: WhatsApp.
- Meta: Compra em até 30 dias.

**Hibernando.** Poucas compras e duas a três semanas sem voltar. Valor individual baixo: reativar só se for barato.

- Objetivo: Reativar com custo mínimo.
- Campanha: Oferta de reativação de baixo custo. Combo do dia.
- Canal: Disparo automático (WhatsApp ou e-mail).
- Meta: Taxa de volta e custo por cliente que volta.

**Em risco.** Compravam com frequência e estão há mais de um mês sem voltar. Grande parte da perda esperada: receita relevante em jogo.

- Objetivo: Reter: é a prioridade da matriz de risco.
- Campanha: Contato pessoal perguntando o motivo; oferta só se houver motivo operacional. Pesquisa curta (duas perguntas) em troca de um benefício na volta.
- Canal: WhatsApp pessoal ou ligação da loja.
- Meta: Volta em 90 dias; perda esperada evitada.

**Não pode perder.** Eram dos que mais compravam e sumiram há mais de um mês. Frequência e ticket mais altos entre os que estão saindo: cada um vale muito.

- Objetivo: Recuperar com contato direto antes que virem Recuperáveis.
- Campanha: Contato direto do gerente e oferta forte. Entender o que mudou (atraso, preço, concorrente); prato favorito por conta da casa.
- Canal: Ligação ou WhatsApp pessoal.
- Meta: Volta em 30 dias.

**Dormentes.** Pouca frequência e três a quatro semanas sem comprar. Valor baixo, ainda na base ativa.

- Objetivo: Lembrar a marca a custo baixo.
- Campanha: Régua automática de lembrete. Frete grátis nos dias de menor movimento.
- Canal: Disparo automático.
- Meta: Volta em 60 dias.

**Perdidos.** Uma ou duas compras e mais de um mês sem voltar. Muitos clientes, pouco valor cada; a maior parte não volta.

- Objetivo: Não gastar mais do que vale.
- Campanha: Só campanha de baixo custo. Datas fortes (aniversário, feriado, jogo).
- Canal: Disparo em massa.
- Meta: Custo por cliente recuperado.

**Recuperáveis.** Saíram da base ativa há pouco (de 3 a 6 meses sem comprar). O maior estoque de receita passada que ainda volta com alguma frequência.

- Objetivo: Recuperar os de maior valor antes de virarem Inativos.
- Campanha: Público da campanha de recuperação; aqui o cupom pode se pagar. Cupom de volta com validade curta.
- Canal: WhatsApp e e-mail.
- Meta: Volta em 90 dias e resultado da campanha.

**Inativos.** Sem compra há mais de 6 meses. Base histórica; a volta é rara.

- Objetivo: Reativar em massa só se o custo for quase zero.
- Campanha: Só reativação em massa de custo zero. Oferta de reencontro em datas fortes.
- Canal: E-mail ou disparo em massa.
- Meta: Custo por cliente reativado.

## Quadrantes da matriz de valor

Clientes ativos com 2 ou mais compras em 12 meses; o ponto médio é a mediana de cada eixo.

| Quadrante | Regra | Quem são | Política |
|---|---|---|---|
| Estrelas | frequência e ticket acima da mediana | Compram muito e gastam bem: o núcleo da receita. | Reconhecimento e exclusividade; proteger do concorrente, sem desconto. |
| Habituais | frequência acima e ticket abaixo da mediana | Vêm sempre, mas gastam pouco por vez. | Subir o ticket: combos, bebida e sobremesa junto (cross-sell), porção maior. |
| Ocasionais de valor | frequência abaixo e ticket acima da mediana | Gastam bem quando vêm, mas vêm pouco. | Trazer mais vezes: lembrete no intervalo típico, benefício na próxima compra. |
| Esporádicos | frequência e ticket abaixo da mediana | Pouca frequência e ticket baixo. | Custo mínimo: régua automática; investir só se mudarem de quadrante. |

## Medidas (79)

Medidas do modelo, uma pasta por tema (Vendas, Clientes, RFV, Cohort, CLV, Risco, Cupom, Entrega, Migração, Apoio). Valores em R$ estão na escala mascarada (fator fixo): compare proporções, não o valor absoluto.

### Vendas

| Medida | O que mede |
|---|---|
| `[Pedidos]` | Pedidos no contexto, válidos e cancelados. |
| `[Pedidos válidos]` | Pedidos não cancelados. |
| `[Pedidos cancelados]` | Pedidos cancelados. |
| `[% Cancelamento]` | Pedidos cancelados ÷ todos os pedidos. |
| `[Faturamento]` | Soma do valor pago dos pedidos válidos (R$, escala mascarada). |
| `[Desconto concedido]` | Soma do desconto dos pedidos válidos (R$). |
| `[% Pedidos com desconto]` | Pedidos válidos com desconto ÷ pedidos válidos. |
| `[Ticket médio]` | Faturamento ÷ pedidos válidos. |

### Clientes

| Medida | O que mede |
|---|---|
| `[Pedidos identificados]` | Pedidos válidos com cliente identificado. |
| `[% Pedidos identificados]` | Pedidos identificados ÷ pedidos válidos. ATENÇÃO: só 20% dos pedidos identificam o cliente; as análises de cliente valem para esse recorte. |
| `[Clientes compradores]` | Clientes identificados com pedido válido no contexto. |
| `[Clientes novos]` | Clientes cuja primeira compra caiu no período filtrado (sem os antigos). |

### RFV

| Medida | O que mede |
|---|---|
| `[RFV Data de posição]` | Data em que o RFV é calculado: o último dia do período filtrado, limitado ao último pedido da base. Sem filtro, é a data de posição dos modelos. |
| `[RFV Clientes]` | Clientes com compra até a data de posição nos segmentos selecionados (dSegmento). Regra: notas pelos cortes de dCorteRFV e segmento pela dGradeRFV; fora da base ativa, Recuperáveis e Inativos (dParametroRFV). |
| `[RFV Clientes ativos]` | Como [RFV Clientes], só a base ativa: compra dentro do último corte de recência (90 dias no case). |
| `[RFV % dos ativos]` | Clientes ativos do segmento ÷ todos os clientes ativos na data de posição. |
| `[RFV Valor 12 meses]` | Gasto nos 12 meses até a data de posição dos clientes dos segmentos selecionados. |
| `[RFV % do valor]` | Valor na janela do segmento ÷ valor na janela de toda a base ativa. Vazio para Recuperáveis e Inativos (mesma base do notebook 02). |
| `[RFV Recência média (dias)]` | Média de dias desde a última compra, na data de posição. |
| `[RFV Frequência média]` | Média de dias com compra em 12 meses, na data de posição. |
| `[RFV Segmento do cliente]` | Segmento de um cliente na data de posição (vazio quando há mais de um cliente no contexto). |

### Cohort

| Medida | O que mede |
|---|---|
| `[Cohort Clientes da safra]` | Clientes cuja primeira compra caiu na safra (mês), sem os antigos. |
| `[Cohort Clientes ativos]` | Clientes da safra com compra válida no mês safra + k (k = dMesesDesdeSafra). Meses depois do último mês da base ficam vazios. |
| `[Cohort Retenção]` | Clientes ativos no mês k ÷ clientes ativos no mês da safra (M0). |

### Novos clientes

| Medida | O que mede |
|---|---|
| `[Novos % positivação em 90 dias]` | Clientes de safra com rótulo fechado que fizeram a segunda compra em até 90 dias ÷ todos os de rótulo fechado. |
| `[Novos Clientes na janela]` | Clientes com primeira compra nos últimos 90 dias que ainda não voltaram. |
| `[Novos Positivações esperadas]` | Soma das chances dos clientes na janela: segundas compras esperadas se nada for feito. |
| `[Novos Chance se não voltou]` | Chance de positivar para quem ainda não voltou depois de d dias (d = fJanelaPositivacao[Dias desde a primeira compra]). |
| `[Novos % das segundas compras]` | Parte das segundas compras já feitas até d dias depois da primeira. |
| `[Permanência Ainda na base ativa]` | Parte do grupo ainda na base ativa d dias depois da primeira compra. Use com um recorte só (fPermanencia[Recorte]). |

### CLV

| Medida | O que mede |
|---|---|
| `[CLV 12 meses]` | Soma do valor esperado em 12 meses (MBG/NBD + Gamma-Gamma, calculado pelo Python na data de posição). |
| `[CLV P(ativo) médio]` | Probabilidade média de os clientes ainda estarem ativos (MBG/NBD). |

### Risco

| Medida | O que mede |
|---|---|
| `[Risco Clientes]` | Clientes recorrentes ativos na matriz de risco. |
| `[Risco Probabilidade média]` | Probabilidade média de abandono em 90 dias. |
| `[Risco Valor em jogo]` | Gasto esperado em 12 meses se os clientes continuarem ativos. |
| `[Risco Perda esperada]` | Soma de probabilidade de abandono × valor em jogo. ATENÇÃO: os modelos subestimam o abandono em cerca de 10 p.p.; trate como piso. |
| `[Risco % da perda]` | Perda esperada do recorte ÷ perda esperada total. |

### Perdas e causas

| Medida | O que mede |
|---|---|
| `[Perdas Perda atribuída]` | Perda esperada atribuída às causas no contexto (R$). |
| `[Perdas % em sinais de comportamento]` | Parte da perda esperada atribuída a sinais de comportamento (silêncio, frequência, ritmo), e não à operação. |
| `[Perdas Receita perdida pela operação (12 meses)]` | Receita direta perdida em 12 meses pelas causas operacionais com efeito confirmado (piso). |
| `[Perdas Voltas perdidas pela operação (12 meses)]` | Voltas em 60 dias que não aconteceram por causas operacionais com efeito confirmado. |

### Simulador de campanhas

| Medida | O que mede |
|---|---|
| `[Campanha Clientes no público]` | Clientes nos públicos selecionados, na data de posição. |
| `[Campanha Voltas naturais]` | Voltas em 90 dias que aconteceriam sem campanha. |
| `[Campanha Voltas a mais]` | Voltas em 90 dias que a campanha traz a mais (clientes × uplift, limitado ao que falta para 100%). |
| `[Campanha Margem a mais]` | Margem das voltas a mais: voltas a mais × valor de uma volta (piso ou teto) × margem. |
| `[Campanha Custo do contato]` | Clientes contatados × custo por contato. |
| `[Campanha Custo do cupom]` | Desconto dado a todos que compram: quem volta pela campanha e quem voltaria de qualquer jeito. |
| `[Campanha Cupom para quem já voltaria]` | Parte do custo do cupom que vai para clientes que comprariam sem campanha. |
| `[Campanha Resultado]` | Margem a mais menos custo do contato e do cupom. Negativo: a campanha não se paga com essas hipóteses. |
| `[Campanha Retorno por R$ investido]` | Resultado ÷ custo da campanha. |
| `[Campanha Uplift de equilíbrio (p.p.)]` | Uplift a partir do qual a campanha se paga. Vazio: o cupom custa mais que a margem de uma volta e nunca se paga. |
| `[Campanha Meses de fluxo para o teste]` | Meses de entradas no segmento para juntar o teste com controle de 50% (vale para uma célula segmento × uplift). |
| `[Campanha Resultado só contato (eixo)]` | Resultado da campanha sem cupom para cada uplift do eixo. |
| `[Campanha Resultado com cupom (eixo)]` | Resultado da campanha com o cupom escolhido para cada uplift do eixo. |

### Previsão da carteira

| Medida | O que mede |
|---|---|
| `[Previsão Base ativa]` | Base ativa prevista (escolha um ritmo). |
| `[Previsão Base ativa (p10)]` | Limite inferior da faixa de 80%. |
| `[Previsão Base ativa (p90)]` | Limite superior da faixa de 80%. |
| `[Previsão Receita do trimestre]` | Receita identificada prevista no trimestre. |
| `[Previsão Receita acumulada]` | Receita prevista somada desde hoje. |
| `[Previsão Resultado acumulado]` | Margem a mais menos custo da campanha, somados desde hoje. |
| `[Previsão Base ativa hoje]` | Base ativa identificada na data de posição. |
| `[Previsão Base ativa em 12 meses sem campanha]` | Base ativa prevista em 12 meses sem campanha, no ritmo escolhido. |
| `[Previsão Resultado em 12 meses: contato]` | Resultado de 12 meses do contato sem cupom em todos os públicos. |
| `[Previsão Resultado em 12 meses: contato + cupom]` | Resultado de 12 meses do contato em todos os públicos com cupom em Recuperáveis e Inativos. |

### Cupom

| Medida | O que mede |
|---|---|
| `[Cupom % entradas com desconto]` | Clientes de safra cuja primeira compra teve desconto ÷ clientes de safra. |
| `[Cupom Clientes com 12 meses]` | Clientes de safra com 12 meses completos de história. |
| `[Cupom Receita 12 meses por cliente]` | Gasto médio nos 12 meses a partir da primeira compra (comparação bruta; o ajuste está em fComparacaoCupom). |
| `[Cupom % recompra em 12 meses]` | Clientes com 12 meses de história que voltaram ÷ todos eles. |

### Entrega

| Medida | O que mede |
|---|---|
| `[Entrega Tempo médio (min)]` | Média dos minutos de entrega dos pedidos entregues (5 a 180 min). |
| `[Entrega % acima de 75 min]` | Entregas acima de 75 min ÷ entregas com tempo registrado. |
| `[Entrega Efeito na volta (p.p.)]` | Efeito da faixa de entrega na chance de voltar em 60 dias, com o cliente controlado. |
| `[Entrega Volta em 60 dias (bruta)]` | Parte dos pedidos da faixa seguidos de nova compra em 60 dias, sem controlar o cliente (número bruto, enganoso). |
| `[Entrega Pedidos entregues]` | Pedidos entregues com tempo registrado (5 a 180 min). |
| `[Entrega Pedidos acima de 75 min]` | Pedidos entregues em mais de 75 minutos. |

### Migração

| Medida | O que mede |
|---|---|
| `[Migração Clientes]` | Clientes que passaram do segmento de origem ao de destino. |
| `[Migração % da origem]` | Parte dos clientes do segmento de origem que foi para o destino no trimestre (probabilidade de transição). |

### Apoio

| Medida | O que mede |
|---|---|
| `[Apoio @ Último pedido]` | Data do último pedido da base. |
| `[Apoio @ Primeiro pedido]` | Data do primeiro pedido da base. |
| `[Apoio @ Posição dos modelos]` | Data de posição do CLV e da matriz de risco calculados pelo Python. |

## Tabelas (29)

### fBacktestCarteira

*fato*. Previsões feitas em datas passadas, só com o que se sabia nelas, comparadas com o que aconteceu (cenário sem campanha, ritmo médio). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Data da previsão | Fim de mês em que a previsão foi feita. |
| Meses à frente (backtest) | Distância entre a previsão e o resultado. |
| Trimestres de treino | Trimestres observados até a data da previsão. |
| Base ativa prevista (backtest) | O que o modelo previu. |
| Base ativa real | O que aconteceu. |
| Receita prevista (backtest) | Receita do trimestre prevista. |
| Receita real | Receita do trimestre que aconteceu. |
| Erro na base ativa | Previsto ÷ real − 1. |
| Erro na receita | Previsto ÷ real − 1. |

### fCausaPerda

*fato*. Perda esperada da matriz de risco repartida entre motivos (SHAP positivo dos atributos com direção de negócio, notebook 11). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Causa | Motivo: silêncio, queda de frequência, pouca frequência no ano, ritmo espaçado, entrega lenta, cancelamento. |
| Perda atribuída | Parte da perda esperada (R$) atribuída à causa. |
| % da perda | Perda atribuída ÷ perda esperada total. |
| Clientes com a causa principal | Clientes em que esta é a causa de maior perda. |
| Operacional | Verdadeiro para causas que a operação controla (entrega, cancelamento). |

### fCausaTestada

*fato*. Causas que a empresa controla, testadas comparando o cliente com ele mesmo (efeito fixo, notebook 11): efeito na chance de voltar em 60 dias e o custo em 12 meses. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Causa | Situação testada. |
| Diferença bruta (p.p.) | Volta com a situação menos volta sem ela, sem controlar o cliente. |
| Efeito dentro do cliente (p.p.) | Mudança na chance de voltar quando o mesmo cliente passa pela situação. |
| IC 5% | Limite inferior do intervalo de 90% (bootstrap por cliente). |
| IC 95% | Limite superior do intervalo de 90%. |
| Efeito confirmado | Verdadeiro quando o intervalo de 90% exclui o zero. |
| Pedidos em 12 meses | Pedidos com a situação nos 12 meses até a posição. |
| Voltas perdidas em 12 meses | Pedidos com a situação × efeito (só efeito confirmado). |
| Receita perdida em 12 meses | Voltas perdidas × ticket médio (piso: não conta as compras depois da volta). |
| Conclusão | Efeito confirmado (o intervalo de 90% exclui o zero) ou sem efeito detectável. |

### fComparacaoCupom

*fato*. Quem entra com e sem desconto, em 12 meses: resultados brutos e ajustados por IPW (notebook 07).

| Coluna | Descrição |
|---|---|
| Resultado | O que se compara: recompra, dias com compra, receita, desconto e % das compras seguintes com desconto. |
| Sem desconto (bruto) | Média de quem entrou sem desconto. |
| Com desconto (bruto) | Média de quem entrou com desconto. |
| Sem desconto (ajustado) | Média ponderada por IPW de quem entrou sem desconto. |
| Com desconto (ajustado) | Média ponderada por IPW de quem entrou com desconto. |
| Diferença ajustada | Com menos sem, ajustado. |
| IC 5% | Limite inferior do intervalo de 90% da diferença (bootstrap). |
| IC 95% | Limite superior do intervalo de 90% da diferença. |

### fEfeitoEntrega

*fato*. Efeito do tempo de entrega na volta do cliente em 60 dias, comparando o cliente com ele mesmo (efeito fixo por cliente, notebook 08), ao lado do número bruto.

| Coluna | Descrição |
|---|---|
| Faixa de entrega | Faixa do tempo de entrega. |
| Volta em 60 dias (bruta) | Parte dos pedidos da faixa seguidos de nova compra em 60 dias, sem controlar o cliente. |
| Efeito dentro do cliente (p.p.) | Diferença na chance de voltar em 60 dias em relação à média do próprio cliente, em pontos percentuais. |
| IC 5% | Limite inferior do intervalo de 90% (bootstrap por cliente). |
| IC 95% | Limite superior do intervalo de 90%. |
| Pedidos | Pedidos na faixa (só clientes com pedidos em mais de uma faixa). |

### fJanelaPositivacao

*fato*. Janela de ativação do cliente novo (notebook 10): quando acontecem as segundas compras e a chance de ainda positivar para quem não voltou depois de d dias. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Dias desde a primeira compra | Dias desde a primeira compra (0 a 180). |
| % das segundas compras | Parte das segundas compras (até 180 dias) já feitas até este dia. |
| % dos novos já positivados | Parte de todos os clientes novos que já fizeram a segunda compra até este dia. |
| Chance se não voltou | Chance de positivar em 90 dias para quem ainda não voltou depois deste número de dias (até 90). |

### fMigracaoSegmento

*fato*. Quantos clientes passaram de um segmento RFV para outro entre duas posições trimestrais seguidas (notebook 06). Clientes novos ficam de fora.

| Coluna | Descrição |
|---|---|
| Posição de chegada | Fim do trimestre de chegada. |
| Segmento de origem | Segmento na posição anterior. |
| Segmento de destino | Segmento na posição de chegada. |
| Clientes | Clientes que fizeram a passagem. |

### fPedido

*fato*. Um pedido por linha, de todas as lojas e canais, válido ou cancelado, com o status de entrega. Base de vendas, do RFV e do cohort. Para compras de clientes, filtre cancelado = falso e identificado = verdadeiro.

| Coluna | Descrição |
|---|---|
| Data | Data do pedido (deslocada por um número fixo de semanas na máscara). |
| Hora | Hora do pedido (0 a 23). |
| Turno | Diurno ou Noturno. |
| Tipo de pedido | Delivery, Salão, Ficha ou Balcão. |
| Canal | Canal de venda: iFood, Site próprio, Salão etc. Entre os clientes identificados, 99% entram pelo iFood. |
| Cancelado | Verdadeiro quando o pedido foi cancelado. Cancelados ficam fora de vendas, RFV e cohort. |
| Valor | Valor pago do pedido, já com o desconto (R$, escala mascarada por um fator fixo). |
| Desconto | Desconto concedido no pedido (R$). |
| Acréscimo | Acréscimo cobrado no pedido (R$). |
| Taxa de entrega | Taxa de entrega cobrada (R$). |
| Situação da entrega | Situação no sistema de entrega: Entregue, Em andamento ou Cancelado. |
| Gargalo | Etapa que mais demorou no pedido: Cozinha, Espera do motoboy ou Entrega. |
| Minutos de entrega | Tempo total do pedido entregue, em minutos. Só pedidos entregues entre 5 e 180 min; fora disso, vazio. |
| Faixa de entrega | Faixa do tempo de entrega (até 30 min ... 120 a 180 min). |
| Entrega lenta | Verdadeiro quando a entrega passou de 75 minutos. |
| Com desconto | Verdadeiro quando o pedido teve desconto. |
| Identificado | Verdadeiro quando o pedido tem cliente identificado. |

### fPermanencia

*fato*. Curvas de permanência do cliente novo (Kaplan-Meier, notebook 10): parte ainda na base ativa a cada semana, do dia 91 ao 365, por recorte. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Recorte | Como os clientes são divididos: positivou em 90 dias, desconto na entrada, loja de entrada ou entrega da 1ª compra. |
| Grupo | Grupo dentro do recorte. |
| Dias desde a primeira compra | Dias desde a primeira compra (semanal). |
| Ainda na base ativa | Parte dos clientes do grupo ainda sem completar 90 dias sem comprar. |

### fPermanenciaResumo

*fato*. Resumo da permanência por grupo (notebook 10).

| Coluna | Descrição |
|---|---|
| Recorte | Como os clientes são divididos. |
| Grupo | Grupo dentro do recorte. |
| Clientes | Clientes de safra no grupo. |
| Dias de vida no 1º ano | Dias médios na base ativa nos primeiros 365 dias (área sob a curva). 90 é o mínimo, por definição. |
| Ativos em 6 meses | Parte ainda na base ativa 182 dias depois da primeira compra. |
| Ativos em 1 ano | Parte ainda na base ativa 365 dias depois da primeira compra. |

### fPrevisaoCarteira

*fato*. Previsão da carteira identificada em 3, 6, 9 e 12 meses (cadeia de Markov trimestral entre segmentos + entrada de novos, notebook 13), por ritmo de calibragem e cenário de campanha. Faixa = 80% das simulações que sorteiam trimestres observados. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Ritmo | Trimestres usados para calibrar: todos (médio) ou os 3 últimos (recente). |
| Cenário | sem campanha; contato sem cupom em todos os públicos; contato + cupom em Recuperáveis e Inativos. |
| Meses à frente | 0 = hoje (data de posição). |
| Horizonte | hoje, 3 meses ... 12 meses. |
| Base ativa prevista | Clientes identificados na base ativa no fim do período (projeção central). |
| Base ativa (p10) | Limite inferior da faixa de 80%. |
| Base ativa (p90) | Limite superior da faixa de 80%. |
| Receita do trimestre | Receita identificada prevista no trimestre que termina no mês (mês 0 = último trimestre real). |
| Receita do trimestre (p10) | Limite inferior da faixa de 80%. |
| Receita do trimestre (p90) | Limite superior da faixa de 80%. |
| Receita acumulada | Receita prevista somada desde hoje. |
| Custo da campanha no trimestre | Contato + cupom no trimestre. |
| Custo acumulado | Custo da campanha somado desde hoje. |
| Receita a mais acumulada | Receita acumulada menos a do cenário sem campanha no mesmo ritmo. |
| Margem a mais acumulada | Receita a mais × margem (config/negocio.toml). |
| Resultado acumulado | Margem a mais menos custo acumulado. |
| Base ativa a mais | Base ativa prevista menos a do cenário sem campanha. |

### fPublicoCampanha

*fato*. Públicos do simulador de campanhas: um segmento do RFV por linha, calibrado na história (notebook 12). Chance natural, ticket e valor de uma volta vêm dos dados; uplift, desconto, custo e margem são hipóteses escolhidas nas tabelas de parâmetro. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Segmento | Público da campanha (segmento do RFV na data de posição). |
| Tipo de campanha | retenção (base ativa) ou recuperação (fora da base ativa). |
| Clientes hoje | Clientes no segmento na data de posição. |
| Entradas por mês | Clientes que entram no segmento por mês (média dos últimos 12 meses): o fluxo de uma campanha contínua. |
| Chance natural | Parte do público que compra nos 90 dias seguintes sem campanha (média de várias posições passadas). |
| Chance natural mínima | Menor chance natural entre as posições usadas na calibragem. |
| Chance natural máxima | Maior chance natural entre as posições usadas na calibragem. |
| Ticket do público | Valor médio das compras de quem volta: é o que o cupom desconta. |
| Valor da volta (piso) | Piso do valor de uma volta: só a compra da volta (o ticket). |
| Valor da volta (teto) | Teto do valor de uma volta: receita em 12 meses de quem volta menos a de quem não volta (inclui perfil, não só efeito). |
| Observações na calibragem | Cliente × posição usados para calibrar. |

### fRiscoCliente

*fato*. Matriz de risco dos clientes recorrentes ativos (2 ou mais compras em 12 meses e compra nos últimos 90 dias) na data de posição: probabilidade de abandono em 90 dias, valor em jogo, perda esperada, ação e motivo. Calculada pelo Python (notebook 09).

| Coluna | Descrição |
|---|---|
| Probabilidade de abandono | Chance de nenhuma compra nos 90 dias seguintes: média do MBG/NBD com o gradient boosting. |
| Probabilidade pelo boosting | Probabilidade de abandono pelo gradient boosting com restrições monotônicas. |
| Probabilidade pelo MBG/NBD | Probabilidade de nenhuma compra em 13 semanas pelo MBG/NBD. |
| CLV 12 meses | Valor esperado do cliente em 12 meses (já desconta o abandono). |
| Valor em jogo | O que o cliente deve gastar em 12 meses se continuar ativo: CLV ÷ P(ativo). |
| Perda esperada | Probabilidade de abandono × valor em jogo (R$). |
| Faixa de risco | Probabilidade de abandono em faixas de 20 pontos: muito baixo ... muito alto. |
| Faixa de valor | Quintil do valor em jogo entre os clientes da matriz: muito baixo ... muito alto. |
| Ação | Regra de negócio da matriz: o custo da ação acompanha o valor; a urgência, o risco (1 = contato pessoal ... 6 = sem ação). |
| Motivos | Os dois atributos que mais elevam o risco do cliente (SHAP), em texto. |
| Dias sem comprar | Dias desde a última compra na data de posição. |
| Compras em 12 meses | Dias com compra nos 12 meses até a posição. |
| Data de posição | Data em que o risco foi calculado. |
| Segmento | Segmento RFV na data de posição. |
| Causa principal | Motivo com a maior parte da perda esperada do cliente (atribuição por SHAP, notebook 11). É o que o modelo enxerga, não prova de causa. |

### fTesteCampanha

*fato*. Desenho do teste com grupo de controle (metade do público sem campanha): clientes necessários para detectar cada uplift (95% de confiança, poder de 80%) e meses de fluxo do segmento para juntá-los (notebook 12). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Segmento | Público do teste. |
| Uplift a detectar | Uplift que o teste precisa enxergar. |
| Clientes no teste | Campanha + controle. |
| Meses de fluxo | Clientes no teste ÷ entradas por mês no segmento. |

### dCalendario

*dimensão*. Um dia por linha, do mês de início da base ao fim do ano da posição, com o clima do dia. A data de posição do RFV é o último dia do período filtrado.

| Coluna | Descrição |
|---|---|
| Data | Dia (chave). |
| Ano | Ano. |
| Mês | Mês abreviado (jan a dez). |
| Início do mês | Primeiro dia do mês (usado pelo cohort). |
| Ano-mês | Mês e ano (ex.: nov/23). |
| Dia da semana | Segunda a domingo. |
| Sexta a domingo | Verdadeiro de sexta a domingo, os dias de pico do delivery. |
| Período da semana | segunda a quinta ou sexta a domingo. |
| Clima | Condição do tempo no dia: Ensolarado, Nublado, Garoa, Chuvoso ou Sem registro. |
| Sensação térmica | Frio, Ameno ou Quente, relativo ao próprio local (terços da máxima do dia, sem graus). |

### dCliente

*dimensão*. Um cliente por linha, com nome fictício e o que é fixo dele: primeira compra, safra, desconto de entrada e as saídas estatísticas do Python (CLV de 12 meses e probabilidade de estar ativo na data de posição).

| Coluna | Descrição |
|---|---|
| Nome | Nome fictício (Fulano, Beltrano, Cicrano...). Nenhum nome real está na base. |
| Primeira compra | Data da primeira compra válida. |
| Safra | Mês da primeira compra (o cohort agrupa por ele). |
| Cliente antigo | Verdadeiro quando a primeira compra caiu nos meses de aquecimento da base: o cliente já existia e não forma safra. |
| Loja de entrada | Loja da primeira compra. |
| Entrou com desconto | Verdadeiro quando a primeira compra teve desconto. |
| Faixa de desconto na entrada | Desconto da primeira compra em % do valor bruto: sem desconto, até 10%, 10 a 20%, 20 a 30%, mais de 30%. |
| Receita nos 12 meses da entrada | Valor gasto nos 12 meses a partir da primeira compra. Só clientes de safra com 12 meses completos de história. |
| Recomprou em 12 meses | Verdadeiro quando o cliente voltou em até 12 meses da primeira compra (só safras com 12 meses de história). |
| Segmento na posição | Segmento RFV calculado pelo Python na data de posição. Para o segmento em outra data, use as medidas RFV. |
| P(ativo) | Probabilidade de o cliente ainda estar ativo na data de posição (modelo MBG/NBD). |
| Compras previstas em 12 meses | Compras esperadas nos 12 meses seguintes à posição (MBG/NBD). |
| CLV 12 meses | Valor esperado do cliente nos 12 meses seguintes: compras previstas × gasto esperado por compra (MBG/NBD + Gamma-Gamma). |
| Status da positivação | Clientes de safra: positivou (segunda compra em até 90 dias), não positivou, ou na janela (primeira compra há menos de 90 dias e ainda sem a segunda). Vazio para clientes antigos. |
| Positivou em 90 dias | Verdadeiro quando a segunda compra veio em até 90 dias. Vazio quando o rótulo ainda não fechou (primeira compra há menos de 90 dias) e para clientes antigos. |
| Dias até a segunda compra | Dias entre a primeira e a segunda compra (vazio se não voltou). |
| Dias desde a primeira compra | Dias da primeira compra até a data de posição. |
| Chance de positivar | Só para quem está na janela: chance de ainda fazer a segunda compra, pelo tempo de silêncio desde a primeira (notebook 10). |

### dCorteRFV

*dimensão*. Cortes do RFV, parametrizados em config/negocio.toml (no case, o ciclo de compra do food service). As medidas RFV dão ao cliente a maior nota cujo corte ele atinge. Para outro negócio, mude a configuração e rode o pipeline.

| Coluna | Descrição |
|---|---|
| Nota | Nota de 5 (melhor) a 1. |
| Recência até (dias) | Dias sem comprar até este limite dão a nota. Acima do corte da nota 1, o cliente sai da base ativa. |
| Frequência mínima | Dias com compra na janela a partir dos quais o cliente recebe a nota. |

### dCustoContato

*dimensão*. Parâmetro do simulador de campanhas (escolha na segmentação). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Custo por contato | R$ por cliente contatado (mensagem, disparo), na escala de valores da base. |

### dDesconto

*dimensão*. Parâmetro do simulador de campanhas (escolha na segmentação). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Desconto | Cupom em % do ticket, válido em uma compra. 0% = só contato. |

### dGradeRFV

*dimensão*. Regra de negócio do RFV: a nota de recência e a de frequência definem o segmento. Editável: mudar a grade muda o segmento nas medidas RFV. Os cortes que dão as notas estão em dCorteRFV. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Nota de recência | Nota de 1 a 5 pelos dias sem comprar (cortes em dCorteRFV). |
| Nota de frequência | Nota de 1 a 5 pelos dias com compra na janela (cortes em dCorteRFV). |
| Segmento | Segmento que sai do par de notas. |

### dLoja

*dimensão*. As quatro lojas da rede, com nome fictício por zona.

| Coluna | Descrição |
|---|---|
| Loja | Zona Sul, Zona Leste, Zona Oeste ou Zona Norte. |
| Início das vendas | Primeiro dia com venda da loja. |

### dMargem

*dimensão*. Parâmetro do simulador de campanhas (escolha na segmentação). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Margem | Margem de contribuição sobre a receita (hipótese: a base não traz custos). |

### dMesesDesdeSafra

*dimensão*. Meses desde a safra (0 a 23), eixo das colunas do cohort. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Meses desde a safra | 0 = mês da primeira compra; k = k meses depois. |

### dParametroRFV

*dimensão*. Parâmetros do RFV além dos cortes (config/negocio.toml): limite dos Recuperáveis e janela da frequência e do valor.

| Coluna | Descrição |
|---|---|
| Parâmetro | Nome do parâmetro. |
| Valor | Valor do parâmetro, em dias. |
| Descrição | O que o parâmetro controla. |

### dSegmento

*dimensão*. Os 13 segmentos do RFV, em ordem, com a ação sugerida. Não tem relação com as outras tabelas: as medidas RFV leem o segmento selecionado e calculam quantos clientes caem nele na data de posição.

| Coluna | Descrição |
|---|---|
| Segmento | Nome do segmento (Campeões ... Inativos). |
| Ação sugerida | O que fazer com quem está no segmento. |

### dUplift

*dimensão*. Parâmetro do simulador de campanhas (escolha na segmentação). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Uplift | Pontos percentuais a mais de volta em 90 dias que a campanha traz (hipótese). |

### dUpliftEixo

*dimensão*. Eixo do gráfico do simulador (uplift de 0 a 20 p.p.). Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Uplift no eixo (p.p.) | Uplift simulado no eixo do gráfico. |

### dValorVolta

*dimensão*. Parâmetro do simulador: que valor dar a uma volta. Sem relação com as outras tabelas.

| Coluna | Descrição |
|---|---|
| Valor da volta | piso: só a compra da volta; teto: 12 meses de quem volta. |

### Pedaco

*apoio*. Infraestrutura das telas HTML, não é dado de negócio: uma linha por pedaço do HTML de cada tela (o visual HTML Content aceita até 32.767 caracteres por valor).

## Relacionamentos (4)

| De | Para | Observação |
|---|---|---|
| `fPedido.'Data'` | `dCalendario.'Data'` | muitos para um |
| `fPedido.'Loja'` | `dLoja.'Loja id'` | muitos para um |
| `fPedido.'Cliente'` | `dCliente.'Cliente'` | muitos para um |
| `fRiscoCliente.'Cliente'` | `dCliente.'Cliente'` | muitos para um |
