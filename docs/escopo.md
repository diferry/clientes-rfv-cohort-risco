# Escopo — Clientes: RFV, cohort e matriz de risco

**Versão:** 3 · 2026-12-19 (F5) · Alessandro Ferreira (DiFerry Consultoria)

Documento de trabalho do projeto: o que foi planejado, decidido e entregue em cada fase. A visão para quem chega está no `README.md`.

## 1. Objetivo

Projeto de portfólio para o GitHub: mostrar, sem alarde, uso real de Python e Power BI em análise de clientes de food service. Responde a quatro perguntas:

1. **Quem são e quanto valem os clientes?** (RFV)
2. **Eles voltam?** (cohort, sobrevivência)
3. **Quem vai embora, quanto isso custa e por quê?** (CLV probabilístico + matriz de risco explicada)
4. **O que a operação e o canal têm a ver com isso?** (canal de aquisição, cupom, atraso e cancelamento → abandono)

Tom: técnico e direto. O README explica decisões e limitações; nada de badge, contador ou superlativo.

## 2. Base de dados

**Origem:** base real de uma rede de food service, publicada aqui como "Churras Brasa" e já anonimizada no nível de empresa, lojas e produtos. Rede de 4 lojas, 1 cidade, 26 meses (out/2021 a dez/2023 no calendário publicado; os 3 primeiros meses só como histórico do cohort): 122.939 pedidos, 24.296 com cliente identificado, 7.305 clientes. A tabela de status começa 3 meses depois.

**A base real nunca entra neste repositório.** A máscara roda num projeto privado, com os parâmetros secretos fora do código, e só o resultado vem para cá.

### 2.1 Máscara

| Item | Tratamento |
|---|---|
| Empresa e lojas | Churras Brasa; Zona Sul, Leste, Oeste, Norte (como no case) |
| Cidade e UF | fora |
| Cliente | código novo, sem relação com o do case; o de-para não é gravado |
| Nome | Fulano, Beltrano, Cicrano, Sicrano, Mengano… + nome do meio opcional + sobrenome comum (Silva, Souza, Pereira, Oliveira, Santos, Lima, Costa, Almeida, Rodrigues, Ferreira…) |
| CPF | `000.NNN.NNN-DD` com dígito verificador **inválido de propósito** |
| Datas | deslocadas por um número fixo e secreto de semanas (mantém dia da semana, sazonalidade e intervalos) |
| Hora e turno | mantidos |
| Valores | **fator fixo e secreto × ruído de ~4% por pedido** (o mesmo para valor, desconto e taxa do pedido); sem o ruído, cupom redondo × fator entregaria o fator |
| Canal, parceiro, tipo de pedido | mantidos (iFood, Anota.ai, WhatsApp, Salão, Balcão, Ficha/Senha); o canal com nome do sistema de PDV vira "Site próprio" |
| Desconto, acréscimo, taxa, cancelamento | mantidos (com o fator nos valores) |
| Status e tempos (espera, entrega, total, SLA) | mantidos; o motivo em texto livre fica fora |
| Produtos e itens | desde a F6: produto e categoria com os nomes já mascarados no case de origem (sem foto), valor com o mesmo fator e ruído do pedido; categorias que o case tira das telas de produto ficam fora |
| Clima | resumido, sobre as datas já deslocadas (2.2) |

### 2.2 Clima

| Campo | Valores | Regra |
|---|---|---|
| Condição | Ensolarado, Nublado, Garoa, Chuvoso, Sem registro | da classe de origem (1 sol, 2 nublado, 4 garoa, 3 chuva) |
| Sensação | Frio, Ameno, Quente, Sem registro | **relativa ao local**: tercis da temperatura máxima; a temperatura em graus não é publicada (denunciaria a região) |

O registro de clima começa em 05/09/2022 no calendário publicado; antes disso o dia é "Sem registro". "Tempestade" não existe na origem e não é criado.

### 2.3 Trava

Teste que roda antes de copiar a base e antes de qualquer commit; falha se encontrar:
- CPF com dígito verificador válido, ou CPF da origem;
- nome real da lista de proibidos do case (empresa, lojas, cidade);
- data dentro da janela real sem deslocamento;
- soma de valores igual à soma real ou fora de ±1% de real × fator;
- nome do sistema de PDV;
- id de pedido da origem;
- coluna fora da lista permitida.

## 3. Análises (Python)

| # | Notebook | Conteúdo | Bibliotecas |
|---|---|---|---|
| 01 | `01_conhecendo_a_base` | perfil da base, % identificado por canal, limitações | pandas |
| 02 | `02_rfv` | R, F e V na data de corte; notas 1–5 por quintil; segmentos por regra (tabela editável); comparação com K-Means | scikit-learn |
| 03 | `03_cohort` | safra pelo mês da 1ª compra; matriz de retenção em clientes e em receita; LTV acumulado | pandas, seaborn |
| 04 | `04_sobrevivencia` | tempo até abandonar (Kaplan-Meier) por segmento, canal de aquisição e loja | lifelines |
| 05 | `05_clv` | probabilidade de estar ativo e compras futuras (BG/NBD) e valor por compra (Gamma-Gamma) → CLV 12 meses | pymc-marketing |
| 06 | `06_migracao` | transição entre segmentos RFV de um trimestre para o outro (Markov) e projeção do mix | numpy |
| 07 | `07_canal_e_cupom` | retenção e LTV por canal da 1ª compra; cliente adquirido com desconto × sem; migração iFood → canal próprio | pandas |
| 08 | `08_operacao_e_abandono` | atraso (acima do SLA) e cancelamento → chance de voltar e dias até voltar | pandas, lifelines |
| 09 | `09_matriz_risco` | probabilidade de abandono × CLV em grade 5 × 5; modelo de abandono com motivo por cliente (SHAP); lista priorizada | scikit-learn, shap |

**Definição de abandono (para o modelo do 09):** cliente recorrente ativo (2 ou mais compras em 12 meses e compra nos últimos 90 dias) que não compra nos 90 dias seguintes à data de posição. A regra do percentil 90 do próprio intervalo, pensada no início, foi trocada por um horizonte fixo, que é o que a ação de retenção usa. O BG/NBD (05) não depende dessa regra; o 09 compara os dois.

**Clima entra como contexto**, não como tese: hábito do cliente (compra mais em dia de chuva?), efeito no atraso e, por consequência, no abandono.

O código reutilizável fica em `src/clientes/` (`rfv.py`, `cohort.py`, `clv.py`, `risco.py`), e os notebooks só chamam as funções e comentam.

## 4. Power BI

PBIP com dados de `saida/powerbi/*.parquet` (gerados por `python -m clientes.exportar` e versionados), sem fonte externa e sem Python visual. O PBIP é gerado por um gerador interno, que não vai para a cópia pública, e a Home por `tools/glossario.py --apply`, nessa ordem.

**Tabelas:** `fPedido` (pedido com status, entrega e desconto), `dCliente` (safra, entrada, CLV), `dCalendario` (com clima), `dLoja`, `dSegmento` e `dGradeRFV` (regra editável), `dMesesDesdeSafra`, `fRiscoCliente` (probabilidade, valor em jogo, perda esperada, motivos, ação), `fMigracaoSegmento`, `fEfeitoEntrega`, `fComparacaoCupom` e `Dicionário do Modelo` (Home). Canal ficou fora (99% iFood, ver F1); clima virou coluna do calendário.

**Divisão de trabalho:** o Python calcula o que é estatístico (CLV, sobrevivência, Markov, SHAP); o DAX calcula o que muda com o filtro (RFV na data selecionada, cohort, recortes por loja, período e clima).

**Páginas:** 11 telas em HTML (capa, RFV, cohort, novos clientes, matriz de risco, perdas e causas, simulador de campanhas, previsão da carteira, desconto na entrada, operação e abandono, migração entre segmentos) no visual HTML Content, mais a Home (dicionário do modelo). As páginas nativas da F4 seguem no arquivo, ocultas na leitura.

**Modelo agêntico:** toda tabela, coluna e medida com descrição em português; Home HTML gerada por `tools/glossario.py` já na entrega das medidas.

## 5. Estrutura do repositório

```
clientes-rfv-cohort-risco/
├── README.md                  problema, perguntas, achados, prints, limitações
├── LICENSE
├── pyproject.toml / uv.lock   Python 3.13, dependências fixas
├── config/negocio.toml        cortes do RFV, horizonte do risco, hipóteses de campanha
├── dados/                     parquet mascarado (clientes, pedidos, status, clima, lojas)
├── notebooks/                 01..13
├── src/clientes/              funções (um módulo por análise) e dados das telas
├── testes/                    testes das funções, dos modelos e das telas
├── saida/powerbi/             tabelas e JSON das telas para o Power BI
├── powerbi/                   PBIP
├── tools/                     gerador do PBIP, Home, telas HTML
└── docs/                      proposta, premissas, análises, previsões, plano de ação, dicionário, este escopo e as imagens
```

## 6. Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| F0 | ambiente uv; máscara da base (projeto privado); trava | **concluída em 2026-12-19**: base aprovada, 5 testes passando, commit local |
| F1 | notebooks 01–03 | **concluída em 2026-12-19**: RFV dos 23 meses, matriz de cohort, situação mensal e funil idênticos ao case; valores na razão do fator |
| F2 | notebooks 04–06 | **concluída em 2026-12-19**: MBG/NBD validado em 26 semanas fora da amostra (−11% no total); cupom na entrada com HR 0,87 (p=0,02); matriz de migração com backtest de 22% de erro, usada só para comparar cenários; 13 testes |
| F3 | notebooks 07–09 | **concluída em 2026-12-19**: cupom na entrada com −R$ 48 de receita em 12 meses por cliente (IPW); entrega acima de 75 min com −3,2 p.p. na volta (efeito fixo por cliente, paradoxo de Simpson no bruto); matriz de risco com média MBG/NBD + boosting monotônico (AUC 0,73–0,79 em 4 posições), motivo por SHAP e ação por célula; 18 testes |
| F4 | PBIP + Home HTML | **concluída em 2026-12-19**: 12 tabelas, 46 medidas, 7 páginas; abre no Desktop; DAX = Python em pedidos, faturamento, RFV por segmento em duas datas, cohort, CLV, risco e migração; relatório validado sem erro nem aviso; auditoria do modelo sem achado em aberto |
| F4b | expansão: RFV parametrizado, novos clientes, perdas e causas, simulador de campanhas, previsão da carteira, camada visual | **passo 1 concluído em 2026-12-19**: cortes em `config/negocio.toml` (fonte única do Python e do DAX, tabelas dCorteRFV e dParametroRFV), segmento Recuperáveis (91 a 180 dias sem comprar, 13% de volta) e `rfv.validar_cortes` como método para calibrar outro negócio; DAX = Python nos 13 segmentos em duas datas. **Passo 2 concluído em 2026-12-19**: notebook 10 e página Novos clientes; a primeira compra não prevê a positivação (AUC 0,51), a chance vem do tempo de silêncio (28% no dia 0, 20% com 7 dias, 11% com 30); permanência por Kaplan-Meier (167 contra 90 dias de vida no 1º ano para quem positiva). **Passo 3 concluído em 2026-12-19**: notebook 11 e página Perdas e causas; a perda esperada (R$ 69 mil) é repartida por SHAP: 87% em sinais de comportamento (queda de frequência 29%, silêncio 28%), 13% entrega lenta; só a entrega acima de 75 min tem efeito causal confirmado dentro do cliente (−3,2 p.p., 43 voltas, R$ 1.690 em 12 meses); cancelamento e tirar o desconto de quem usa não têm efeito detectável. **Passo 4 concluído em 2026-12-19**: notebook 12 e página Simulador de campanhas; chance natural, ticket e valor da volta (piso e teto) calibrados por segmento do RFV, hipóteses (uplift, desconto, custo por contato, margem) em `[campanha]` do config e em segmentações no Power BI; contato sem cupom se paga com ~1,3 p.p.; o cupom de 15% gasta 62% do custo com quem voltaria de qualquer jeito e só é plausível em Recuperáveis e Inativos; desenho do teste com controle (5 p.p. cabe no estoque atual, 2 p.p. não). **Passo 5 concluído em 2026-12-19**: notebook 13 e página Previsão da carteira; cadeia de Markov trimestral com entrada de novos, dois ritmos (médio e recente), faixa de 80% por sorteio de trimestres e backtest (erro de 18% em 3 meses); achado: a identificação de clientes caiu de 25% para 14% dos pedidos (iFood de 91% para 75%), então a carteira identificada encolhe em parte por captura; em 12 meses, contato sem cupom deixa ~260 ativos e ~R$ 15 mil a mais, com cupom na recuperação ~560 e ~R$ 20 mil, mas o cupom fica negativo no piso (−R$ 5,5 mil). **Passo 6 concluído em 2026-12-19**: 11 telas HTML (capa + 10 análises) no visual HTML Content, dados de `clientes.telas` (um JSON por tela, gravado pelo `exportar`), motor em `tools/html/` e páginas nativas ocultas na leitura |
| F5 | README, prints, revisão final | **concluída em 2026-12-19**: README com prints das telas, LICENSE, revisão para publicação e pasta do Power BI apontada para o clone por `tools/apontar_pasta.py` |
| F6 | rodada de ajustes e visões novas (3 lotes, revisão do Alessandro entre eles) | **concluída em 2026-12-20**. **Lote 0**: o repositório de trabalho aponta para o próprio clone; `tools/montar_publico.py` monta a cópia pública (caminho neutro, varredura de nomes e caminhos, testes, commit, sem push). **Lote 1**: régua RFV em blocos por segmento, barras R/F/Ticket com filtro cruzado, perfis e campanhas por segmento em `[segmentos]` do config, dicionário escuro. **Lote 2**: funil de positivação (42% fazem a 2ª compra), matriz de valor frequência × ticket (Estrelas: 230 clientes, 56% do valor), sankey da trajetória dos novos (71% inativos aos 3 meses), cohort com escala de calor e tela Metas: termômetro, projeção ETS (statsmodels; backtest 25% × 26% da média simples), plano ótimo por `scipy.optimize.linprog` (só contato, R$ 471 de resultado com R$ 1.000), meta ideal e piso de sustentação; notebook 14. **Lote 3**: itens mascarados (máscara estendida no projeto privado; as tabelas existentes saíram idênticas); cesta e cross-sell com `mlxtend` (1,58 produto por pedido, 31% de anexo de bebida, a 1ª compra não muda a volta); fidelidade e engajamento (salão e ficha com 0% de identificação, cartão com sobremesa a cada 5 empata com 3,3% de frequência); painel *Como foi feito* na Home a partir de `clientes.tecnicas`; notebooks 15 e 16; README e prints |
