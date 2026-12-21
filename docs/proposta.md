# Proposta

## O problema

Um negócio de recompra (restaurante, farmácia, pet shop, academia, distribuidor) costuma olhar o faturamento e não a
carteira. O faturamento do mês esconde três movimentos diferentes: clientes que entram, clientes que voltam e
clientes que somem. Quando o número cai, não se sabe qual dos três caiu, quanto isso custa nem o que fazer.

Este case parte da base de pedidos de uma rede de churrasco com delivery (4 lojas, 26 meses, nome fictício
"Churras Brasa") e responde, em ordem, às perguntas que um gestor faz sobre a carteira:

1. Quem são os clientes e quanto vale cada grupo?
2. Eles voltam? Em quanto tempo?
3. Quem está indo embora, quanto isso custa e por quê?
4. Vale a pena fazer campanha? Com ou sem cupom? Para quem?
5. Como fica a carteira em 3, 6 e 12 meses?
6. Que meta perseguir e quão perto estamos dela?
7. O que oferecer junto, e a quem?
8. Vale um programa de fidelidade? Quanto vale identificar o cliente?

## O que se entrega

| Entrega | Para quem | Onde |
|---|---|---|
| Relatório Power BI com 14 telas, navegação e um quadro "Entenda" em cada uma | gestor, dono, marketing | `powerbi/` |
| Lista priorizada de clientes com risco, valor em jogo, motivo e ação | quem faz o contato | tela Matriz de risco |
| Simulador de campanha com ponto de equilíbrio por segmento | marketing, financeiro | tela Campanhas |
| Plano ótimo de campanha dentro de um orçamento e as metas que saem dele | gestor | tela Metas |
| Notebooks com o método e a validação de cada análise | analista, quem avalia o trabalho | `notebooks/` |
| Regras de negócio num arquivo só, editável | quem adapta o case | `config/negocio.toml` |

Os documentos desta pasta organizam o raciocínio:

- [premissas.md](premissas.md): o que foi assumido, de onde veio cada número e o que muda se ele estiver errado;
- [analises.md](analises.md): cada análise com a pergunta, a técnica, o resultado e a leitura de negócio;
- [previsoes.md](previsoes.md): os modelos de previsão, como foram validados e até onde valem;
- [plano-de-acao.md](plano-de-acao.md): o que fazer, para quem, em que ordem e como medir;
- [dicionario.md](dicionario.md): segmentos, medidas e tabelas do modelo;
- [escopo.md](escopo.md): o histórico do projeto, fase a fase.

## Por que este desenho

**Regras de negócio fora do código.** Os cortes do RFV, o horizonte do abandono, a margem, o custo do contato, o
orçamento, o brinde e os perfis de cada segmento ficam em `config/negocio.toml`. O Python e o Power BI leem o mesmo
arquivo. Trocar de negócio é trocar números, não reescrever o projeto.

**Cada número com sua validação.** Modelo de abandono com AUC fora da amostra, CLV conferido em 26 semanas que o
modelo não viu, previsões com backtest, efeitos causais comparando o cliente com ele mesmo e o DAX conferido contra
o Python. Quando um modelo não ganha de uma regra simples, o case diz isso (ver [previsoes.md](previsoes.md)).

**Hipótese separada de dado.** O que vem da história (chance natural de voltar, ticket, valor de uma volta) é
calculado. O que a base não tem (margem, custo de contato, efeito de campanha) é hipótese explícita, e a resposta
vira um ponto de empate a testar: "a campanha se paga se trouxer 1,3 p.p. a mais de volta".

**Python para a estatística, Power BI para a leitura.** O Python calcula o que é estatístico (CLV, sobrevivência,
Markov, SHAP, otimização) e grava parquet; o DAX calcula o que muda com o filtro (RFV na data escolhida, cohort,
recortes por loja e período).

## Como aplicar ao seu negócio

| Passo | O que fazer | Onde |
|---|---|---|
| 1. Base | Pedidos com data, valor, loja e código do cliente; itens se houver | `dados/` (mesmas colunas) |
| 2. Ciclo de recompra | Medir o intervalo típico entre compras e ajustar as faixas de recência e frequência | `[rfv]`; método em `rfv.validar_cortes` e no notebook 02 |
| 3. Horizonte do abandono | Quanto tempo sem comprar significa "esqueceu a marca" | `[risco] horizonte` |
| 4. Economia da campanha | Margem, custo por contato, desconto | `[campanha]` |
| 5. Orçamento e metas | Verba do trimestre; metas fixas, se houver | `[metas]` |
| 6. Cesta | O que é produto principal, bebida e adicional | `[cesta]` |
| 7. Fidelidade | Brinde, custo, a cada quantos pedidos, canais sem identificação | `[fidelidade]` |
| 8. Textos | Perfil, campanha, canal e meta de cada segmento | `[segmentos]`, `[quadrantes]` |
| 9. Rodar | `python -m clientes.exportar`, atualizar o relatório, `tools/glossario.py --apply` | README, "Como rodar" |

Exemplos de leitura em outros setores:

- **Farmácia:** recompra mensal de uso contínuo. A régua de recência se alonga (30/45/60/90 dias), a cesta mostra o
  que acompanha o medicamento e a fidelidade usa o CPF que o caixa já pede.
- **Pet shop:** ração tem ciclo previsível. O "tempo de silêncio" do notebook 10 vira lembrete de reposição.
- **Academia ou assinatura:** frequência é presença, abandono é cancelamento. A matriz de risco e o simulador
  funcionam igual.
- **Distribuidor B2B:** cliente é CNPJ, o ticket é alto e o contato é do vendedor. A ação "contato pessoal" da matriz
  de risco vira agenda do representante.

## Limites

O case usa uma base real mascarada (ver README, "Dados"). Só ~20% dos pedidos identificam o cliente, a base não tem
histórico de campanha, custo nem margem, e os valores estão multiplicados por um fator. Proporções, comparações e
efeitos valem; o R$ absoluto não. Os detalhes estão em [premissas.md](premissas.md).
