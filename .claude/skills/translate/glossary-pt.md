# Portuguese glossary and style guide

Binding for every agent that translates or checks the learning material into Portuguese (`pt`). Readers: district
health officers, ministry of health staff and trainers in Portuguese-speaking Africa. The terms follow what
people translated for the Modeling App, chap-blocks and Chap Core in the same Transifex project, so the slides use the
words of the screens they explain.

## Style

- **Variant**: European Portuguese with AO1990 spelling, as the modeling app: *utilizador, registo, ecrã, ficheiro,
  detetado, ação, ótimo, atualizar, caraterística*. Never Brazilian forms: *usuário, tela, arquivo, baixar, treinamento,
  umidade, time/equipe* (→ *equipa*), *provedor* (→ *fornecedor*, as Chap Core), *habilitar* (→ *ativar*), gerunds for
  progress (*Loading…* → *A carregar…*, *Drawing…* → *A desenhar…*). Never pre-AO spellings (*actualizar, acção,
  detectado*).
- **Address**: formal, no *você*, no *tu*. Use the imperative of the formal form (*Selecione*, *Compare*, *Veja*), a
  verb without a pronoun (*Pode alterar…*, *Quando pede uma previsão…*), or the impersonal (*quando se pede…*, *é
  possível…*). "Your" is *o seu / a sua*, or left out when clear.
- **Tone**: plain, short sentences, like the English. No jargon a district health officer would not know. Keep
  "simulated" visible: case numbers on master are simulated, never make them sound real.
- **Length**: about as long as the English (slides have a fixed size and large text). Portuguese runs longer: drop
  articles and words that carry nothing, choose the shorter synonym, never add explanations the English lacks.
- **Sentence case** everywhere, as the English: *Modelos de referência e previsões*, not *Modelos de Referência e
  Previsões*. Month and weekday names lowercase in running text (*em maio*, *12 de novembro de 2026*); only the first
  word of a text is capitalized, so a lone month label is *Maio*.
- **Quotes**: « » without inner spaces (as the modeling app: *Remover «{{name}}»?*); “ ” inside them. The English
  “…” and \"…\" both become «…».
- **Numbers written in the text**: decimal comma (*0,5*, *2,8*, *14,3*), as the modeling app and Chap Core (*Quantil
  0,25*). No separator for 4 digits (*1000*), a space from 5 (*10 000*). Percent without space (*80%*). Ranges keep the
  en dash (*10–90%*, *2020–2025*). Numbers inside `{{values}}`, `<code>` or formulas (*log(1+x)*) are not touched
  (the code formats values with a point; a slide may show *0.42* from a value next to *0,5* in the text: accept it).
  Ordinals of percentiles as the app: *the 10th percentile* → *o percentil 10*. *1 in 10* → *1 em cada 10*. *Share of*
  → *proporção de* (as the references).
- **Never translated**: Chap (masculine: *o Chap*), DHIS2 (*o DHIS2*), chap-core, product names (Modeling App, Climate
  App, Open Geo Service, GeoService, Model Marketplace: feminine for the apps, *a Modeling App*; masculine for the rest),
  model names and ids (CHAP-EWARS, EWARS, `configurable_baseline_model`), metric names and acronyms (CRPS, MAE, RMSE,
  MAPE, F1, TP/FP/TN/FN), data products (ERA5, CHIRPS), PDF, PowerPoint, CSV, YAML, API, QR, anything in `<code>`, file
  names, commands, URLs, Jira keys, and keyboard keys: *(P)*, *(E)*, *(F)*, *C*, *Esc* stay, because the keys do not
  change with the language (the modeling app keeps *(H)*, *(L)* too). "R squared" is written *R²*. Acronyms that have a
  Portuguese form take it: WHO → *OMS*, PPV → *VPP*, SD → *DP*.
- **Values and tags**: keep every `{{value}}` and every tag (`<strong>…</strong>`, `<link>…</link>`, `<em>`,
  `<muted>`, `<code>`) exactly as written, the same number of times; they may move within the sentence where the
  grammar needs it. Translate the text inside a tag, except `<code>`. Self-closing tags (`<light/>`, `<dark/>`,
  `<median/>`, `<observed/>`, `<miss/>`, `<link/>`, `<br/>`) are legend swatches or breaks: keep each right before the
  words it marks. Keep `\n` line breaks. Write so a value needs no agreement: *o modelo {{model}}*, *a semana {{week}}*.
  Where English glues letters to a value (`{{unit}}s`, `{{name}}'s`), rewrite: *{{periods}} períodos ({{unit}})*, *de
  {{name}}*.
- **Plurals**: Transifex wants 3 forms for `pt`: [0] *one*, used for 0 and 1; [1] *many*, for exact millions; [2]
  *other*. Write [1] the same as [2]. All three must agree in number: *{{count}} resposta / {{count}} respostas /
  {{count}} respostas* (the modeling app sometimes wrote the plural in [0]; do not copy that).
- **Fix what Transifex filled from memory** when it is wrong for this text: *Back* is *Voltar* (not *Costas*);
  *Validating / Testing* are stage labels in a table next to *Training / Predicting* (seminar-statistics), so
  *Validação / Teste* (not *Validando / Testando*); *Refresh* *Atualizar* (not pre-AO *Actualizar*); *Done*
  *Concluído* (accent); *Summary* *Resumo*; *Check* is the kicker of quiz slides (*Check: question 1 of 5*), so
  *Verificação* (not *Verifica*); *Background* is a part name, so *Contexto* (not *Antecedentes*).

## Two words that English keeps apart

- **forecast / prediction**: every reference uses *previsão* for both (*Configuração de previsão*, *Intervalo de
  previsão*, *Previsão mediana*), and the material uses them nearly as synonyms. Keep *previsão* for both; *predict* is
  *prever*; *predicted values* are *valores previstos* (never *previsões* when the English means the many values of one
  forecast). Never *predição*.
- **evaluation / backtest**: *avaliação* (the broad act) / *teste retrospetivo* (the method). Never *avaliação* for
  backtest, nor *benchmarking* for evaluation. "To score" is *pontuar* / *dar uma pontuação*, so *avaliar* stays for
  evaluate.
- **model / modeling package / model template / configured model / trained model**: *modelo / pacote de modelação /
  template de modelo / modelo configurado / modelo treinado*. *Modelo* is taken by "model", so "template" stays
  *template* (masculine: *o template*); never *modelo template* or *modelo* for template.
- **org unit / location**: *unidade organizacional* / *local* (as the Modeling App screens). Avoid *localização* for a
  place.
- **signal / alert**: *sinal* / *alerta*. The Modeling App now says signals (*política de sinais*); keep *alerta* only
  where the English says alert.
- **train a model / training (a course)**: *treinar, treino* / *formação, formador*. Never *treinamento*.
- **baseline / reference**: *modelo de referência* (or *referência* when the English says "baseline" alone, as the
  app) / *referência*. Both are rare together; where they meet, write *modelo de referência* for baseline.

## Terms

| English | Portuguese | Note |
| --- | --- | --- |
| Chap | Chap | *o Chap*; never CHAP |
| chap-core, Chap Core | chap-core, Chap Core | as in the English |
| (DHIS2) Modeling App | Modeling App | *a Modeling App*: the name users find in DHIS2 and the App Hub; avoid *Aplicação de Modelação* and *aplicação Modeling* (both in the app, inconsistent) |
| Climate App | Climate App | *a Climate App* |
| Open Geo Service, GeoService | Open Geo Service, GeoService | *o Open Geo Service* |
| Model Marketplace | Model Marketplace | *o Model Marketplace* |
| modeling (activity) | modelação | not *modelagem* |
| model | modelo | |
| modeling package | pacote de modelação | new |
| model template | template de modelo | app; only where the English says it (Chap's screens); avoid *modelo template* |
| template | template | *o template*; new |
| configured model | modelo configurado | app |
| trained model | modelo treinado | new |
| hyperparameter | hiperparâmetro | new |
| configuration | configuração | app |
| settings | definições | app |
| forecast (noun) | previsão | |
| to forecast, to predict | prever | *fazer a previsão* where *prever* reads badly |
| prediction | previsão | app; see above |
| predicted value(s) | valor(es) previsto(s) | |
| probabilistic forecast | previsão probabilística | new |
| median forecast | previsão mediana | ui |
| prediction interval | intervalo de previsão | ui |
| 80% band, 50% band | banda de 80%, banda de 50% | *banda*: Chap Core (*bandas de incerteza*); new |
| light band, dark band | banda clara, banda escura | new |
| middle line | linha central | new |
| range (of values) | intervalo | *80% range* → *intervalo de 80%* |
| prediction setup | configuração de previsão | app |
| setup (alone) | configuração | app |
| decision support setup | configuração de apoio à decisão | new |
| evaluation | avaliação | app |
| to evaluate | avaliar | |
| evaluation setup | configuração da avaliação | new |
| evaluation specification | especificação da avaliação | app has *especificação de teste retrospetivo* |
| evaluation plot | gráfico de avaliação | core |
| backtest, backtesting | teste retrospetivo, testes retrospetivos | app, core |
| backtest parameters | parâmetros do teste retrospetivo | app |
| benchmark | benchmark | app keeps it: *o benchmark* |
| pretended now-point | momento presente fictício | new; *now-point* alone: *momento presente*; not *simulado*, which is kept for the simulated case numbers |
| to backtest | fazer um teste retrospetivo | |
| split | divisão | app, core |
| split point | ponto de divisão | new |
| horizon | horizonte (de previsão) | app, core |
| N periods/weeks/months ahead | N períodos/semanas/meses à frente | app, core |
| N months back | N meses para trás | new |
| baseline model, baseline | modelo de referência, referência | core, app; avoid *linha de base* |
| comparison model | modelo de comparação | new |
| reference (model) | (modelo de) referência | core |
| seasonal shift persistence | persistência com desvio sazonal | new; keep the English if shown as a model id |
| seasonal median | mediana sazonal | new |
| global median | mediana global | new |
| persistence | persistência | new |
| covariate | covariável | app |
| feature | caraterística | app, core; *variável* when it means a covariate column |
| climate data | dados climáticos | core (*variáveis climáticas*) |
| weather, future weather | meteorologia, meteorologia futura | app |
| rainfall | precipitação | *chuva* where the English is casual (*rainy season* → *época das chuvas*) |
| temperature | temperatura | |
| (relative) humidity | humidade (relativa) | lm; not *umidade* |
| population | população | |
| case(s) | caso(s) | |
| case numbers | números de casos | |
| cases per 1,000 people | casos por 1000 habitantes | core |
| incidence | incidência | core |
| dengue, malaria | dengue, malária | *a dengue* |
| disease | doença | |
| outbreak | surto | app, core |
| outbreak indicator | indicador de surto | lm |
| alert (noun) | alerta | lm, core |
| to raise an alert/signal | gerar um alerta/sinal | app |
| alert policy | política de alertas | new; plural like *política de sinais* |
| signal | sinal | app, ui |
| signal policy | política de sinais | app |
| signal review | revisão de sinais | app |
| level | nível | app |
| threshold | limiar | app; not *limite* |
| endemic threshold | limiar endémico | ui |
| probability | probabilidade | |
| reported (cases) | notificado(s) | new; the surveillance word; *what was reported* → *o que foi notificado*; avoid *reportado* |
| observed | observado | core |
| real value, actual | valor real, real | ui, core |
| dataset | conjunto de dados | app |
| data source | fonte de dados | app |
| data element | elemento de dados | app |
| indicator | indicador | |
| org unit, organisation unit | unidade organizacional | app; never *unidade de organização* |
| location | local | app; avoid *localização* |
| district | distrito | |
| province | província | |
| region | região | |
| period, period type | período, tipo de período | app |
| week, weekly | semana, semanal | |
| month, monthly | mês, mensal | |
| season | época | core (*mês da época*) |
| seasonal, seasonality | sazonal, sazonalidade | core |
| peak | pico | new |
| trend | tendência | app |
| time series | série temporal | new |
| historical data, past data | dados históricos, dados anteriores | app |
| train (a model) | treinar | |
| training | treino | app; never *treinamento* |
| training data | dados de treino | app |
| training period | período de treino | app (one place has *treinamento*; avoid) |
| fit (a model) | ajustar | new |
| retrain | voltar a treinar | new |
| tune, tuning | afinar, afinação | app |
| test set | conjunto de teste | new |
| validation, validation year | validação, ano de validação | new |
| held-out year | ano reservado | new |
| cross-validation, nested cross-validation | validação cruzada, validação cruzada aninhada | new |
| overfitting | sobreajuste | new |
| data leakage | fuga de dados | new; not *vazamento* (BR) |
| selection bias | viés de seleção | core (*viés*) |
| bias | viés | core |
| calibration, calibrated | calibração, calibrado | core |
| sharpness | nitidez | core |
| uncertainty, uncertain | incerteza, incerto | core |
| too sure / too uncertain | demasiado confiante / demasiado incerto | new |
| sample | amostra | core |
| spread | dispersão | core |
| distribution | distribuição | |
| quantile, percentile | quantil, percentil | app, ui |
| median, mean, average | mediana, média, média | |
| metric | métrica | app |
| score (noun) | pontuação | app, core |
| to score | pontuar | see above; app has *avaliado*, avoid here |
| error | erro | |
| absolute error, squared error | erro absoluto, erro quadrático | core |
| coverage | cobertura | new |
| miss (how far off), typical miss | erro, erro típico | new; *off by {{miss}}* → *erro de {{miss}}*; *big misses count more* → *os erros grandes contam mais* |
| misses the outbreak | não deteta o surto | |
| false alarm | falso alarme | new |
| precision (= PPV) | precisão | |
| target (coverage, prediction) | alvo | app, core (*valor-alvo*); *on target* → *no alvo* |
| window (of months) | janela | new |
| rank, ranking, leaderboard | posição, classificação, classificação | new; *place 3 of 12* → *3.º lugar em 12* |
| estimate | estimativa, estimar | |
| standard deviation | desvio-padrão | app |
| unseen (seasons, data) | não vistas no treino, novos | new; *unseen seasons* → *épocas não usadas no treino*, *épocas novas* where short |
| luck, lucky | sorte, ter sorte | *it was just lucky* → *teve apenas sorte* |
| honest / vague / sharp (a forecast) | honesto / vago / nítido | new; metaphors for calibration and sharpness |
| ridge, ridge penalty | ridge, penalização ridge | new; *penalty* alone → *penalização* |
| regression tree, non-linear regression | árvore de regressão, regressão não linear | new |
| curve of degree N | curva de grau N | new |
| bootstrapping | bootstrap | new; *o bootstrap* |
| Winkler score | pontuação de Winkler | core |
| sensitivity, specificity | sensibilidade, especificidade | core |
| R squared | R² | |
| linear regression, Poisson regression | regressão linear, regressão de Poisson | new |
| random forest | floresta aleatória | new |
| machine learning | aprendizagem automática | new; not *aprendizado de máquina* (BR) |
| log scale | escala logarítmica | core has *escala log1p* for log1p |
| plot, chart | gráfico | app, core |
| map | mapa | |
| run (noun), to run | execução, executar | app |
| job | tarefa | app |
| pipeline (Open Geo Service) | pipeline | new; *o pipeline*, the object's name on its screens |
| dry run, go live | execução de teste, ativar | new |
| future-weather provider | fornecedor de meteorologia futura | core; app has BR *provedor* |
| notification | notificação | not to be confused with *notificado* (reported cases); context separates them |
| import | importar, importação | app |
| save | gravar | app |
| delete | apagar | app |
| download | transferir | not *baixar* (in the app, BR) |
| dashboard | painel | app (*Painel de Instrumentos* in full) |
| server, instance | servidor, instância | app |
| install | instalar | |
| token | token | ui |
| user | utilizador | app |
| screen | ecrã | |
| file | ficheiro | ui |
| review, reviewer | revisão / rever, revisor | app |
| approve | aprovar | app |
| promote (a model to a prediction setup) | promover | new |
| verified | verificado | new |
| experimental | experimental | app |
| analyst, modeller | analista, modelador | new |
| ministry of health | Ministério da Saúde | capitalized as a name |
| district health officer | técnico de saúde distrital | new |
| user story | história de utilizador | new |
| mockup | maqueta | new; never *design* |
| proposal | proposta | |
| feedback | comentários, opinião | new; not *feedback* |
| slide | diapositivo | new; pt-PT norm |
| presenter | apresentador | new |
| session | sessão | |
| seminar, webinar | seminário, webinar | new |
| trainer | formador | new |
| quiz | questionário | new |
| answer, question | resposta, pergunta | |
| poll (live) | votação | new |
| goal, goals | objetivo, objetivos | new |
| take home | a reter | new: *<strong>A reter:</strong>* |
| recap | recapitulação | new |
| practice (after a session) | exercícios | new; *Session 1 · Practice* → *Sessão 1 · Exercícios* |
| demo | demonstração | new |
| What you will be able to do | O que será capaz de fazer | new |
| simulated | simulado | |

### Decided when the material was translated

Every text uses these. Where two Portuguese words are given, the note says which goes where.

| English | Portuguese | Note |
| --- | --- | --- |
| default (setting, value), by default | predefinição, predefinido, por predefinição | app (*Predefinições de modelação*); never *padrão*, *por defeito*, *por omissão*; *Chap default* → *Predefinição do Chap* |
| skill ratio | rácio de desempenho | where a text introduces it: *rácio de desempenho (skill ratio)*, Portuguese first; elsewhere without the English |
| as a share (of) | em proporção (de) | *in what share* → *em que proporção*; not *como proporção* |
| Lower is better / higher is better | Quanto mais baixo, melhor / quanto mais alto, melhor | always this form |
| cases off, off by N | erro em casos, erro de N | header *Erro (casos)*; *cases off, on average* → *erro em casos, em média*; the verb *errar (por) N* is fine |
| hit / miss (coverage: in or out of the band) | acerto / falha | *erro* stays for how far off |
| held out, held-out year/periods | reservado, ano/períodos reservados | |
| left out (a season, a week, a split point) | deixado de fora, fica de fora | not *excluído*, not *reservado* |
| leave-one-out | «deixar um de fora» | quotes in running text; *Deixar um de fora* without quotes as a label |
| round (of a backtest, an experiment, cross-validation) | ronda | *outer/inner round* → *ronda externa/interna* |
| fold (cross-validation) | grupo | |
| row (of a table) | linha | rephrase where it clashes with *linha central*; never *fila* |
| time of year | altura do ano | *época* stays for season |
| season (malaria season, rainy season) | época, época das chuvas | never *estação* |
| last month seen, months seen | último mês observado, meses observados | not *visto* |
| middle value (plain word for median) | valor do meio | |
| shift, shifted (forecasts moved a fixed % up or down) | deslocamento, deslocado | *no shift* → *sem deslocamento*; *shifted baseline models* → *modelos de referência deslocados*; *desvio* only in *persistência com desvio sazonal* |
| {{percent}}% higher / lower | {{percent}}% acima / abaixo | *Baseline, 5% lower* → *Referência, 5% abaixo* |
| gap (difference between two scores) | diferença | |
| pick (noun) | o modelo escolhido (the model), a escolha (the act, or where short) | |
| percentage points; points (alone) | pontos percentuais; pontos | |
| made-up (district, data; scores, tables, a name) | fictício; inventado | |
| developers (of a model; of software) | criadores; programadores | *model developer* as a persona → *programador de modelos* |
| decline, declined (signals) | recusar, recusado | ui (*Recusar*, *Recusado*); never *rejeitar* |
| approve, pending | aprovar, pendente | ui |
| guided setup, step | configuração guiada, passo | step names *Dados / Avaliar / Promover / Prever* |
| Modeling App page names | Modelos, Conjuntos de dados, Avaliar, Comparar, Prever, Verificar dados, Predefinições de modelação | app; menu paths with →: *Avaliar → Benchmarks* |
| app buttons | «Executar previsão», «Continuar», «Editar configuração», «Limpar e importar», «Utilizar saídas de sinais» | app |
| prediction run | execução de previsão | |
| logs; breadcrumbs | registos; trilho de navegação | app |
| data item (DHIS2) | item de dados | |
| analytics tables (DHIS2) | tabelas de análise | not *tabelas analíticas*; DHIS2 app labels (*aplicação Manutenção*, *Visualizador de dados*, *Mapas*) not checked against DHIS2's pt UI |
| schedule, scheduled | agendamento, agendado | app (*Previsões agendadas*) |
| roles (user roles) | funções | |
| facility (health facility) | unidade de saúde | never *unidade sanitária* |
| per person, per {{people}} people | por habitante, por {{people}} habitantes | |
| rank (verb), rank by; ranking; org unit ranking | ordenar, ordenar por; classificação; classificação de unidades organizacionais | *rank* as a noun → *posição* |
| naive model, naive baseline | modelo ingénuo, referência ingénua | |
| building blocks (chap-blocks) | blocos de construção | not *componentes* |
| prototype; release (noun), to release, release notes | protótipo; versão, lançar uma versão, notas de versão | *prototype / release* side by side → *protótipo / versão final* |
| CLI, command line | a CLI, linha de comandos | |
| slider; view (a teaching widget) | cursor; vista | |
| link; browser; tab; laptop; screenshot | ligação; navegador; separador; portátil; captura de ecrã | |
| email | e-mail | |
| full screen; pen (draw tool) | ecrã inteiro; caneta | |
| Save as PDF (browser print window) | «Guardar como PDF» | the browser's label; *save* elsewhere stays *gravar* |
| live (session) | em direto | *Live now* → *Em direto*; never *ao vivo* |
| room (live session); scan the (QR) code | sala; leia o código | |
| reads (a metric reads the middle line); judge (a band) | analisa; analisar | *avaliar* stays for evaluate |
| report (a score, a finding) | indicar, comunicar | |
| against / compared with the baseline | face à referência, face ao modelo de referência | *em relação a* also fine |
| experiment | experiência | |
| accuracy, accurate | exatidão, exato | *precisão* is PPV |
| deterministic / probabilistic (metric) | determinística / probabilística | |
| proper scoring rule | regra de pontuação própria | |
| whiskers, middle half (box plot) | bigodes, metade central | |
| warning sign | aviso | *sinal* stays for signal |
| Reset (button) | Repor | |
| auto-regressive | autorregressivo | |
| resampling; cherry-picking | reamostragem; escolher só o que convém | |
| overstate | sobrestimar | |
| headline metrics | métricas principais | |
| busy / quiet / zero week | semana intensa / calma / sem casos | |
| missed outbreak | surto não detetado | avoid *surto falhado* |
| early warning; response action | alerta precoce; ação de resposta | |
| required probability; exceedance probability; endemic channel | probabilidade exigida; probabilidade de excedência; canal endémico | |
| how far ahead (the horizon); how far ahead a forecast was made | até onde (se) prevê; com que antecedência | *made 3 months ahead* → *feita com 3 meses de antecedência* |
| Training / Predicting (row labels) | Treino / Previsão | next to *Validação / Teste* |
| linear regression on X | regressão linear sobre X (predictors), regressão linear de Y (response) | *on the rate* → *da taxa* |
| plain linear regression | regressão linear comum | never *simples* (one predictor) |
| draw (a sample, bootstrap) | sortear, sorteio, sorteado | |
| negative binomial; variance; regularization; slope | binomial negativa; variância; regularização; declive | |
| skill (versus luck) | mérito | a Claude skill: *a skill* |
| driver (of a disease); pathogen | fator; agente patogénico | |
| personal access token; preview; data provider | token de acesso pessoal; pré-visualização; fornecedor de dados | |
| log in | iniciar sessão | |
| lowest and highest of each day | os mínimos e máximos de cada dia | for temperature alone *a mínima e a máxima diárias* |
| GitHub issue, pull request; reader (user stories) | a issue, o pull request; leitor | |
| deploy, deployed | implementar, publicado | |
| deck | apresentação | |
| month names inside a sentence, also through {{month}} | lowercase: *janeiro … dezembro* | only a label that starts a text is capitalized |
| Coverage 10-90 (metric) | Cobertura 10-90 | where a text names the Modeling App's column, the label the app shows |
| step between splits, step (backtest parameter) | espaçamento entre divisões, espaçamento | app label; *a step of 1* → *um espaçamento de 1*; *passo* stays for steps of a guide or a setup |
| number of training runs, training runs | número de execuções de treino, execuções de treino | app |
| lead (of the better model) | vantagem | |
| (weeks of) notice | (semanas de) antecedência | *less notice* → *menos antecedência* |
| hold off (on a prediction setup) | não criar nenhuma (por agora) | *If you held off* → *Se não criou nenhuma* |
| training Chap, training DHIS2, training Open Geo Service | Chap de formação, DHIS2 de formação, Open Geo Service de formação | the instances set up for a session; DHIS2 names like *Training - …* stay English |
| workbook (self-paced session) | caderno de exercícios | |
| label (a participant's tag in a shared login) | etiqueta | *under your label* → *com a sua etiqueta* |
| hint | dica | *Hint for …* → *Dica para …* |
| self-paced | ao seu ritmo | |
| login (username and password) | dados de acesso | *sign in* → *iniciar sessão* |
| bring in (data) | obter | *bring in and import* → *obter e importar* |
| Lao PDR | RDP do Laos | |

## Examples

| English | Portuguese |
| --- | --- |
| `<strong>Every new forecast starts with training.</strong> When you ask Chap for a forecast, it trains the configured model on all the data it has, then predicts. So the model has always learned from the latest data.` | `<strong>Cada nova previsão começa com um treino.</strong> Quando pede uma previsão ao Chap, este treina o modelo configurado com todos os dados que tem e depois faz a previsão. Assim, o modelo aprendeu sempre com os dados mais recentes.` |
| `That is the light band, the 80% band. The dark band is narrower and holds half of the values.` | `Essa é a banda clara, a banda de 80%. A banda escura é mais estreita e contém metade dos valores.` |
| `Pretend it is an earlier date. Hide what came after, forecast it, then compare with what was really reported.` | `Imagine que está numa data anterior. Esconda o que veio depois, faça a previsão e compare com o que foi realmente notificado.` |
| `<strong>Take home:</strong> report the score you expect on new data, not the score on the evaluation.` | `<strong>A reter:</strong> indique a pontuação que espera em dados novos, não a pontuação da avaliação.` |
| `A signal policy sets the levels at which a forecast raises a signal. What was called alerts in the app is now called signals.` | `Uma política de sinais define os níveis a partir dos quais uma previsão gera um sinal. O que na aplicação se chamava alertas chama-se agora sinais.` |
| `The configured model <code>{{model}}</code>, {{weeks}} weeks ahead from week {{week}}.` | `O modelo configurado <code>{{model}}</code>, {{weeks}} semanas à frente a partir da semana {{week}}.` |
| `By the prediction setup's alert policy, "{{policy}}".` | `Segundo a política de alertas da configuração de previsão, «{{policy}}».` |
| `Draw on the slide (P). C clears, Esc stops. Nothing is saved.` | `Desenhar no diapositivo (P). C apaga, Esc termina. Nada é gravado.` |
