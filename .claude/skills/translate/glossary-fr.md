# French glossary and style guide

Binding for every agent that translates or checks the learning material into French (`fr`). French as used in
francophone Africa and international public health (WHO, DHIS2). When a term is missing, add it here; do not invent it
per text.

References: the modeling app, chap-blocks and Chap Core translations in the same Transifex project. "MA✓" below
means a reviewed modeling-app translation, "MA" an unreviewed one, "UI✓" reviewed chap-blocks, "CC" Chap Core,
"LM" the learning-material translation memory, "new" no reference.

## 1. Style

**Register**
- Formal **vous** throughout. Instructions in the imperative: "Choisissez une réponse." Button and menu labels in the
  infinitive, as in the modeling app: "Comparer", "Lancer une prédiction", "Exporter".
- "We" (the team) is **nous**. Chap takes no article: "Chap évalue…", "les scores de Chap".
- Plain words and short sentences, like the English. Readers are district health officers and ministry staff, not
  statisticians: no jargon the English does not have. Keep the English tone: direct, a little informal, never chatty.
- Keep slide text about as long as the English, at most about 20% longer. Slides have a fixed size and large text:
  cut filler ("en effet", "ainsi", "il convient de"), prefer the short word, but never drop content.
- Faithful in meaning, natural in French: restructure a sentence rather than calque English word order. Do not
  translate word by word "the model thinks", "pays off", "too sure of itself"; find the French image
  ("le modèle estime", "est payant", "trop sûr de lui").

**Case and titles**
- Sentence case everywhere: only the first word and proper names get a capital. "Mockups of a possible flow" →
  "Maquettes d’un parcours possible", never "Maquettes d’un Parcours Possible".
- Titles stay plain and descriptive; no final full stop unless the English has one. Months and days are lowercase
  inside a sentence ("17 novembre 2026"); a label standing alone starts with a capital ("Janvier").
- Month abbreviations: janv., févr., mars, avr., mai, juin, juil., août, sept., oct., nov., déc.; capitalised when
  they stand alone on a plot (Janv., Févr.). A month name that a `{{month}}` value puts into a sentence is lowercase.
- "Demo: …", "Try it: …", "Check: …" slide titles → « Démo : … », « Essayez : … », « Vérification : … ».

**Typography**
- A no-break space (U+00A0) before `:` `;` `?` `!` and `%`, and inside « »: "Résultat : 80 %", « modèle type ».
  It keeps "?" or "%" from starting a line on a slide. Not before `:` in code, times or URLs.
- Quotes: English “…” → « … ». Apostrophe: ’ (as in the English source), never mixed with ' in one text.
- Numbers written in the English text: decimal comma (0.12 → 0,12; 1.5 times → 1,5 fois), thousands with a no-break
  space (1,000 → 1 000). Version numbers, ids and code keep their dots (7.6.1, 2.42, 2026W08). Numbers that come in
  through `{{values}}` are formatted by the code: leave them alone.
- Ranges and symbols as in the English: "10–90 %", "×", "★", "→", "·", "°C". Ordinals: 10e percentile, 1re, 2e.
- Dates: "Session 1, 12 novembre 2026". Country names in French (Thaïlande, Vietnam); Laos, Malawi stay.

**Never translated**
- Product and code names: Chap, DHIS2, chap-core, Chap Core, chap-devops, Open Geo Service, GeoService,
  Chap Model Marketplace, Climate Tools, Earth Engine, ERA5-Land, CHIRPS, PowerPoint, Google Slides.
- Metric abbreviations: CRPS, MAE, RMSE, MAPE, F1, log1p. Their gender follows the full name: **le** CRPS (score),
  **la** MAE / RMSE / MAPE (erreur), le score de Winkler. Exceptions, translated: true/false positives/negatives are
  **VP / FP / VN / FN** (vrais positifs, faux positifs, vrais négatifs, faux négatifs), also in formulas
  ("TP / (TP + FN)" → "VP / (VP + FN)"); SD (standard deviation) → **ET** (écart-type).
- Model and baseline ids written as code (`configurable_baseline_model`, `seasonal_shift_persistence`,
  `spread_factor`), everything inside `<code>`, file names, commands, URLs, org unit ids, period codes (2026W08).
- Keyboard letters: "(P)", "(E)", "(F)", "C" stay as they are (the code binds them). Key names are translated:
  Enter → Entrée, Esc → Échap, Shift → Maj, "Alt+click" → Alt+clic.
- Literature references (authors, titles, years).

**Screen labels**
- The modeling app is translated: when a slide names one of its pages, buttons or fields, use the app's French label
  exactly (look it up in the reference modeling-app `.po`, reviewed first), even where this glossary would say it
  differently. Example: "Split period" on screen is « Répartition de période ». Two exceptions, app labels that are
  wrong and go back to the app's reviewers: "Training period" → « Période d’entraînement » (app: « Période de
  formation »), "Model template" → « Modèle type » (app: « Exemple de Modèle »).
- Software with no French interface (Open Geo Service, Chap Core pages, GitHub): keep the English label, in « ».
- Browser, PowerPoint, Google Slides: their usual French label when you are sure ("Enregistrer au format PDF",
  "Fichier > Importer des diapositives"); otherwise the English in « ».

**Values and tags**
- Keep every `{{value}}` and every tag exactly as written, whatever its name: `<strong>…</strong>`, `<em>`, `<u>`,
  `<code>`, `<link>…</link>`, `<muted>`, `<value>`, `<line1>`, `<page>`, self-closing `<observed/>`, `<median/>`,
  `<light/>`, `<dark/>`, `<miss/>`, `<br/>`. Same tags, same count, same nesting. Never translate the tag or value
  names. They may move within the sentence for French word order. A tag pair wraps the French words
  that carry the same meaning; a swatch tag (`<light/>`) stays right before its label.
- Write around values so gender and number do not depend on them: "le modèle {{model}}", "le district {{district}}",
  "en {{year}}", "{{cases}} cas". No ordinal suffix glued to a value except `{{percentile}}e percentile` (as MA✓);
  a rank is "rang {{rank}} sur {{players}}", not "{{rank}}e place".
- A value filled with an English word glued to an "s" (`{{unit}}s`): drop the "s", write "{{unit}}".
- Keep the line breaks (`\n`) of a multi-line label: the same number of lines, broken at natural places.

**Plurals**
- Transifex has 3 French forms: `one` (0 and 1), `many` (round millions), `other`. Write `many` the same as `other`.
- In the `.po` the English `msgid` is the plural text and `msgstr[0]` is the singular. Example:
  "{{count}} weeks" → ["{{count}} semaine", "{{count}} semaines", "{{count}} semaines"].
- French uses the singular for 0: "0 réponse".

## 2. Terms

English terms the team keeps apart stay apart in French:
- **forecast / prediction**: *prévision / prédiction*. A forecast is the cases ahead (median and bands); a
  prediction is the run and object in the modeling app ("prediction setup", "prediction run"). Verbs: forecast →
  prévoir, predict → prédire. Never swap them, even where it would sound more natural.
- **model / modeling package / configured model / trained model**: *modèle / paquet de modélisation / modèle
  configuré / modèle entraîné*. The old name "model template" is *modèle type* (the app's word); do not write
  "paquet de modélisation" for it, the slides contrast the two names.
- **evaluation / backtest / benchmark**: *évaluation / test rétrospectif / banc d’essai*. To score → *noter*
  (not *évaluer*, which is taken by evaluate).
- **baseline / comparison model / reference**: *modèle de référence / modèle de comparaison / point de
  comparaison*. "Référence" alone means the baseline, never the reference row.
- **org unit / location**: *unité d’organisation / emplacement* (avoid *site*).
- **signal / alert**: *signal / alerte*. Signals come from a signal policy in the app; alerts are in outbreak
  metrics (alerts vs outbreaks).
- **training a model / training people**: *entraînement / formation*. Never *formation* for a model (the app's
  "Période de formation" is wrong).
- **miss / standard deviation**: *erreur / écart-type*. Never translate "typical miss" as *écart type*.

### Chap and the platform

| English | French | Note |
| --- | --- | --- |
| Chap | Chap | Never CHAP; no article |
| DHIS2 Modeling App, Modeling App | l’application Modeling | As the app calls itself (MA). "Modeling App 7.6" → l’application Modeling 7.6 |
| DHIS2 Climate App | l’application Climate | new |
| chap-core, Chap Core | chap-core, Chap Core | Not translated |
| Open Geo Service, GeoService | Open Geo Service, GeoService | Not translated |
| Chap Model Marketplace | Chap Model Marketplace | Name kept; generic "a model marketplace" → une place de marché de modèles |
| model service | service de modèle | new |
| server | serveur | UI✓ |
| API token, token | jeton d’API, jeton | UI✓ |
| route | route | UI✓ (DHIS2 route) |
| run (noun) | exécution | MA✓ "Prediction run" → exécution de prédiction |
| to run (a model, a prediction) | exécuter, lancer | MA✓ "Run prediction" → Lancer une prédiction |
| job | tâche | MA✓ |
| import (noun / verb) | importation / importer | MA✓ |
| dry run | essai à blanc | new; "go live" → lancer l’importation réelle (say what is done for real) |
| pipeline | pipeline (m.) | new |
| settings | paramètres | MA✓ for the app's settings; values chosen for a model (past months, penalty) → réglages, "pairs of settings" → combinaisons de réglages; set up a model → paramétrer |
| dashboard | tableau de bord | MA |
| plot, chart | graphique | MA✓; "evaluation plot" → graphique d’évaluation |
| guided setup | configuration guidée | new |
| decision support setup | configuration d’aide à la décision | new |
| promote (a model to a prediction setup) | promouvoir | new; « promouvoir en configuration de prédiction », "ready to promote" → prête pour la promotion |
| review (signals) | examiner; signal review → examen des signaux | MA✓; not *réviser*. pending / approve / decline → en attente / approuver / refuser |
| user story | récit utilisateur | new |
| mockup | maquette | new; never *design* |
| flow (user flow, evaluation flow) | parcours | new; workflow → flux de travail; an approach, a way of working → démarche |
| feedback | retours | new |
| chat (meeting, video call) | discussion | Zoom's label |
| tag (status of a setup) | étiquette | new |
| label (a participant’s code, e.g. Heron4271) | étiquette | new; « sous l’étiquette {{label}} » |
| workbook (practice deck) | cahier d’exercices | new; not shortened to *cahier* |
| training Chap, training DHIS2, training Open Geo Service | le Chap de formation, le DHIS2 de formation, l’Open Geo Service de formation | new; never *de la formation* |
| Decision to support (app field) | « Décision à éclairer » | MA |
| logs | journaux | new |
| coming soon | bientôt disponible | new |
| upload / download | téléverser / télécharger | new |
| schedule, scheduled predictions | planification, prédictions planifiées | MA |
| CLI, command line | la CLI (f.), ligne de commande | new; "the CLI path" → le parcours en CLI |
| building blocks (chap-blocks) | briques | new |
| app shell | shell d’application | new |
| import mapping, covariate mapping | mappage d’importation, mappage de covariables | MA; map a column → associer |
| debug info, debug bundle | informations de débogage | MA |
| monitoring (of a setup) | suivi | MA |
| analytics tables | tables analytiques | DHIS2; "run the analytics tables" → générer les tables analytiques |
| DHIS2 apps (Maintenance, Dashboards, Data Visualizer, Maps, System Settings) | kept in English | their field labels in the app's French |
| GitHub issue, pull request, close | ticket, pull request, fermer | new |
| Helm chart, API workers | chart Helm, processus de l’API (workers) | new |
| breadcrumbs | fil d’Ariane | new |
| user story parts | Récit, Terminé quand, Point de départ, lecteur, objectif, domaine, Transversal | new; statuses in prose: actuel / prévu / proposé; naming the English badge: « current », « planned », « proposed » |
| Mockups, not designs (kicker) | Maquettes, non définitives | new |
| a label of a proposed or planned screen | translated, in « » | « Avancé », « Tous les outils », « Compatibilité des modèles » |
| modeler, analyst | modélisateur, analyste | new |
| reviewer; data setup person; Data setup (lane); setup screen | la personne chargée de l’examen; la personne chargée des données; Préparation; écran de préparation | new |
| look into | étudier | new; not *examiner* (review) |
| places (plain word) | lieux | new; location → emplacement; "{{places}} places" in a file → endroits |
| run Chap (a server) | faire fonctionner Chap | new |
| completeness, how complete | complétude | DHIS2 |
| learning material (the site) | supports de formation | new |
| slide library, data button | bibliothèque de diapositives, bouton des données | new |
| answers service, results key | service des réponses, clé des résultats | new; Live → En direct; no session → hors session |
| skill (Claude) | compétence | new |
| Open Geo Service: pull / push, fetch, template, schedules | récupérer / envoyer, récupérer, gabarit, planifications | new |

### Models

| English | French | Note |
| --- | --- | --- |
| model | modèle | MA✓ |
| modeling package | paquet de modélisation | new; like DHIS2 "paquets de métadonnées" |
| model template | modèle type | MA✓ in most strings; the reviewed label « Exemple de Modèle » is wrong, avoid it |
| template (starter repository) | modèle de dépôt | new |
| configured model | modèle configuré | MA✓ |
| trained model | modèle entraîné | new |
| baseline model | modèle de référence | MA✓; "baseline" alone → référence |
| comparison model | modèle de comparaison | new |
| reference (row others are compared with) | point de comparaison | new; not *référence* |
| naive model | modèle naïf | new |
| persistence | persistance | new (baseline name) |
| seasonal shift persistence | persistance avec décalage saisonnier | new (baseline name) |
| seasonal median | médiane saisonnière | new (baseline name) |
| global median | médiane globale | new (baseline name) |
| covariate | covariable | MA✓ |
| feature (input variable) | variable | CC; never *fonctionnalité* or *entité géographique* |
| hyperparameter | hyperparamètre | new |
| tune, tuning (automatic) | régler, réglage (automatique) | new; not *ajuster* (taken by fit); "tuned config" → configuration réglée |
| candidate (model) | modèle candidat | new |
| weight (in a model or average) | poids | new |
| auto-regressive | autorégressif | new; "Auto-regressive 2" → Autorégressif 2 |
| regression tree | arbre de régression | new |
| configuration | configuration | MA✓ |
| train / training | entraîner / entraînement | MA; never *formation* |
| training data | données d’entraînement | MA |
| training years | années d’entraînement | new |
| fit (noun), fitted | ajustement, ajusté | new; "line fitted" → droite ajustée |
| overfitting | surapprentissage | new; avoid *surajustement* |
| data leakage | fuite de données | new |
| linear regression | régression linéaire | new |
| Poisson regression | régression de Poisson | new |
| random forest | forêt aléatoire | new |
| machine learning | apprentissage automatique | new |
| normal distribution, predictive distribution | loi normale, distribution prédictive | new; "count distributions" → lois de comptage |
| ridge penalty, penalty | pénalité ridge, pénalité | new |
| mechanistic model | modèle mécaniste | new |
| calibrate (a mechanistic model) | calibrer | new |
| shifted baseline model; shift; no shift | modèle de référence décalé; décalage; sans décalage | new; "{{percent}}% higher" → {{percent}} % plus haut; "Baseline, X% lower" → Référence, X % plus bas |
| advanced model | modèle avancé | new |
| rule (of a baseline); pen-and-paper rule | règle; règle calculable à la main | new; "pen and paper" → un papier et un crayon |
| Seasonal median baseline (title) | Médiane saisonnière (référence) | new |
| hold back (shrink effects, coefficients) | freiner | new |
| months back (lags) | « N mois en arrière » on labels | new; in sentences « en remontant N mois » |
| delays / lags of climate effects | effet différé | new |
| learn patterns | apprendre des régularités | new |
| R squared | R² (le R², R² ajusté) | new |
| regression line, straight line | droite | new; fitted line → droite ajustée; curve of degree N → courbe de degré N; number line → axe |
| plain linear regression | régression linéaire ordinaire | new; never *simple* (one covariate) |
| ridge regression, regularization | régression ridge, régularisation | new |
| counts, count data | comptages, données de comptage | new |
| negative binomial | loi binomiale négative | new |
| maximum likelihood fit | ajustement par maximum de vraisemblance | new |
| split, leaf, box (decision tree) | division, feuille, boîte | new; not *découpage* (backtest) |
| closer fit, fits closely | meilleur ajustement, très bien ajusté | new |
| Training / Predicting / Validating / Testing (step labels) | Entraînement / Prédiction / Validation / Test | new; training runs of a backtest → exécutions d’entraînement |
| outcome (value predicted or observed) | résultat | new |
| way 1, ways to sample | méthode 1, méthodes d’échantillonnage | new |

### Forecasts

| English | French | Note |
| --- | --- | --- |
| forecast (noun) | prévision | MA✓ |
| to forecast | prévoir | |
| prediction | prédiction | MA✓ |
| to predict | prédire | MA✓ |
| predicted values | valeurs prédites | CC |
| probabilistic forecast | prévision probabiliste | new |
| median forecast | prévision médiane | new |
| median prediction | prédiction médiane | UI✓ |
| middle line | ligne du milieu | new; plain, like the English (not *ligne médiane*) |
| band | bande | new |
| 80% band, 50% band | bande à 80 %, bande à 50 % | new, as UI✓ "à 80 %" |
| light band, dark band | bande claire, bande foncée | new |
| prediction interval | intervalle de prédiction | UI✓ |
| possible values | valeurs possibles | new |
| quantile | quantile | UI✓; "Quantile 0.1" → Quantile 0,1 |
| percentile | percentile | MA✓; 10th → 10e percentile |
| sample | échantillon | CC |
| draw (samples), drawn from | tirer, tiré de | new; "Chap draws many samples" → Chap tire de nombreux échantillons. Draw on a slide → dessiner |
| uncertainty, unsure | incertitude, incertain | new |
| spread | dispersion | new |
| width, wide, narrow | largeur, large, étroite | new |
| range (80% range) | intervalle (intervalle à 80 %) | new; same thing as the band, seen as numbers |
| flat line | ligne plate | new |
| curve | courbe | new |
| too sure (of itself) | trop sûr (de lui) | new |
| honest (about its uncertainty), vague | honnête, vague | new; "Close and honest" → Proche et honnête |
| horizon, forecast horizon | horizon, horizon de prévision | MA✓ |
| periods ahead, weeks ahead | périodes à l’avance, semaines à l’avance | MA✓ |
| how far ahead | jusqu’où (le modèle prévoit) | new |
| past weeks / months | semaines / mois passés | new; "looking 3 months back" → en remontant 3 mois |
| forecast window | fenêtre de prévision | new |
| prediction setup | configuration de prédiction | MA✓ |
| hindcast | prévision rétrospective | new |
| middle forecast | prévision centrale | new |
| middle value (median in plain words) | valeur du milieu | new |
| middle band (25–75%) | bande du milieu | new |
| half the band width | demi-largeur de la bande | new |
| hit / miss (inside / outside the band) | succès / échec | new; « compte comme un succès »; Inside / Outside labels → Dedans / Dehors |
| {{horizon}} ahead | « Horizon {{horizon}} » (label), « à l’horizon {{horizon}} » (sentence) | new |
| each period ahead | chaque période à venir | new; counts and axes keep "à l’avance"; "say how far ahead (it was made)" → dire combien de temps à l’avance; near and far ahead → à court comme à plus long terme |
| have not happened yet | encore à venir | new |
| Too certain / About right / Too uncertain | Trop sûre / À peu près juste / Trop incertaine | new; feminine for a forecast, masculine for a model. "About right" (pace poll) → À peu près juste |
| close and sharp / far off and sure | proche et nette / loin et sûre d’elle | new; feminine, agreeing with prévision |
| hedge (a wide band) | jouer la prudence | new |
| Neither (fourth quadrant) | Ni l’un ni l’autre | new |
| exceedance probability; cross a threshold | probabilité de dépassement; dépasser un seuil | new |
| point forecast; the point configuration | prévision ponctuelle; la configuration « point » | new |
| supplies (ordered ahead) | intrants | new; usual in francophone African health systems |
| notice (time before a decision) | avance | new; « quatre semaines d’avance », "less notice" → moins d’avance; not *délai* |
| future-weather provider | fournisseur de météo future | MA |
| provider names: Seasonal climatology, Damped persistence, MSTL + ARIMA, Observed weather | kept in English | MA keeps them |

### Evaluation and metrics

| English | French | Note |
| --- | --- | --- |
| evaluation, evaluate | évaluation, évaluer | MA✓ |
| backtest, backtesting | test rétrospectif | MA✓ (one term for both) |
| backtest parameters | paramètres du test rétrospectif | MA |
| evaluation setup | configuration d’évaluation | new |
| evaluation specification | spécification d’évaluation | MA ("spécifications de test rétrospectif") |
| benchmark | banc d’essai | MA✓; not *référentiel* |
| pretended now-point, now-point | présent simulé | new; pl. présents simulés; avoid *origine de prévision* |
| rolling-origin evaluation | évaluation à origine glissante | new |
| split (of a backtest) | découpage | new; the app says *répartition* (use it only to quote its screen) |
| split point | point de coupure | new |
| Split {{number}} (row label) | Découpage {{number}} | new; the column grows to fit it |
| step (between splits) | pas | MA |
| training runs (backtest) | exécutions d’entraînement | MA |
| backtest fields: Forecast periods, Number of splits, Step between splits, Number of training runs | « Périodes de prévision », « Nombre de répartitions », « Pas entre les répartitions », « Nombre d’exécutions d’entraînement » | MA; in prose: découpages, pas |
| lucky stretch | un coup de chance | new; never *période* (forecast period) |
| round | tour | new |
| cross-validation | validation croisée | new; nested → imbriquée; bootstrapping → par bootstrap |
| blocked cross-validation | validation croisée par blocs | new |
| autocorrelation, autocorrelated | autocorrélation, autocorrélé | new |
| lagged cases | cas retardés | new; climate lags stay *effet différé* |
| random effect, latent Gaussian process, random walk | effet aléatoire, processus gaussien latent, marche aléatoire | new |
| classification (supervised); clustering | classification; regroupement (clustering) | new |
| underfitting | sous-apprentissage | new |
| season (part of a model) | saisonnalité | new |
| to log-transform | prendre le logarithme | new |
| leave-one-out | leave-one-out | new; kept, as in French statistics; explain once: « en laissant une année de côté » |
| test set, test year | jeu de test, année de test | new |
| validation year | année de validation | new |
| held-out year | année mise de côté | new |
| unseen seasons | saisons jamais vues | new |
| selection bias | biais de sélection | new |
| bias | biais | CC |
| score (noun) / to score | score / noter | MA✓ noun; "forecasts scored" → prévisions notées |
| metric | métrique | MA✓ |
| error | erreur | MA✓ |
| miss, typical miss, off by | erreur, erreur typique, se trompe de | new; never *écart type* |
| absolute error | erreur absolue | CC |
| squared error | erreur quadratique | CC |
| mean absolute error (MAE) | erreur absolue moyenne (MAE) | CC; keep "MAE", not EAM |
| root mean squared error (RMSE) | racine de l’erreur quadratique moyenne (RMSE) | CC |
| CRPS | CRPS (le) | CC |
| Winkler score | score de Winkler | CC |
| coverage | couverture | new |
| target (coverage target) | cible | MA✓ "la cible de 0,8" |
| calibration, well calibrated | calibration, bien calibré | CC; not *étalonnage* |
| sharpness, sharp | netteté, net | CC |
| ranking, rank | classement, rang | new |
| winner, wins, beats | gagnant, gagne, fait mieux que | new; "beat the baseline" → faire mieux que le modèle de référence |
| luck, lucky | chance, avoir de la chance | new; "a lucky winner" → un gagnant chanceux |
| the best of many (models) | le meilleur parmi de nombreux modèles | new |
| average, mean, harmonic mean | moyenne, moyenne, moyenne harmonique | CC/LM; "on average" → en moyenne |
| gap | écart | new; never for "miss" |
| best / better / worse | meilleur / meilleur / moins bon | MA✓ uses *pire*; prefer *moins bon* in prose. Adverbs: mieux / moins bien |
| Lower is better. | Plus la valeur est basse, mieux c’est. | MA✓ |
| real value, actual values | valeur réelle, valeurs réelles | UI✓ |
| observed | observé | CC |
| truth | réalité, valeur réelle | CC |
| log scale | échelle logarithmique | CC |
| sensitivity, PPV | sensibilité, valeur prédictive positive | CC; PPV as a short label → VPP |
| specificity; false alarm; non-outbreaks; warned of | spécificité; fausse alarme; absences de flambée; anticipés | new; *alarme* keeps it apart from alerte |
| outbreak metrics; headline metrics | métriques de flambée; métriques principales | new |
| held out, hold out, left out (training, cross-validation) | mis de côté, mettre de côté | new; données / périodes / saison mises de côté. Left out of MAPE → exclu (« Chap exclut cette semaine de la MAPE ») |
| skill ratio | ratio de compétence | new; Chap's name (1 − model ÷ baseline) |
| X% better than the baseline | meilleur de X % que le modèle de référence | new; with a verb: fait X % mieux que; after a comma or as a cell: X % de mieux / de moins bien; axis "How much better than the baseline model" → Gain par rapport au modèle de référence |
| beat (where *faire mieux que* does not fit) | surpasser | new |
| N cases off | N cas d’erreur; se tromper de N cas | new |
| percentage points; N points short / closer | points de pourcentage; il manque N points / N points plus près | new; on target → la cible est atteinte |
| Coverage 10-90, 25-75 | Couverture 10-90, 25-75 | new; also when naming Chap's metric |
| disagree (metrics) | diverger, désaccord | new |
| what a metric reads / looks at | porter sur (« Porte sur : ») | new; "reads only the middle line" → ne regarde que la ligne du milieu |
| squaring | élever au carré | new |
| proper scoring rule; noisy score; nested score | règle de score propre; score instable; score imbriqué | new |
| window (of months or split points) | fenêtre | new |
| lead (over the others), ahead of | avance, devant | new |
| multiple comparisons / testing | comparaisons multiples / tests multiples | new |
| draw (noun, bootstrap); drawn / not drawn | tirage; tiré / non tiré | new; block → bloc, longueur des blocs |
| pick (the act of choosing) | le choix | new; the model picked → le modèle choisi |
| fold (cross-validation); outer / inner round | bloc; tour externe / tour interne | new |
| "test" set (BBC-CV) | jeu de « test » | new |
| report (a result) | communiquer | new |
| put into use, in use | mettre en service, en service | new |
| experiment | expérience | new |
| evaluate under a specification | évaluer selon une spécification | new |
| bootstrapping cross-validation | validation croisée par bootstrap | new |
| X of Y weeks | X semaines sur Y | new |
| W{{week}} (tick) | S{{week}} | new |
| ring (marker); Shaded: | cercle; Zone ombrée : | new |
| box plot: box, whiskers, middle half | boîte, moustaches, moitié centrale | new |
| axis tick; How common (axis); up / across | graduation; Fréquence; axe vertical / axe horizontal | new; zoomed in → en gros plan |
| cherry-picking | ne retenir que ce qui vous arrange | new |
| One width for all | Même largeur partout | new |
| time series; expected cases | série temporelle; cas attendus | new |

### Data

| English | French | Note |
| --- | --- | --- |
| data | données (f. pl.) | |
| dataset | ensemble de données | MA✓; avoid *jeu de données* |
| data source | source de données | new |
| data element | élément de données | MA✓ |
| data item | élément de données | MA✓ "Item de données DHIS2" is avoided |
| indicator | indicateur | MA✓ |
| org unit, organisation unit | unité d’organisation | MA✓; never abbreviate (*unité d’org*) |
| org unit level | niveau d’unité d’organisation | MA✓ |
| location | emplacement | MA✓; avoid *site* |
| district, province, region | district, province, région | "district" alone; *district sanitaire* only where the English says health district |
| facility, health facility | formation sanitaire | new; the usual term in francophone Africa; *établissement de santé* where "formation" could be read as a training session |
| period, period type | période, type de période | MA✓ |
| weekly, monthly | hebdomadaire, mensuel | MA✓ |
| week, month, year, season | semaine, mois, année, saison | |
| seasonal, seasonality | saisonnier, saisonnalité | CC |
| peak | pic | CC |
| trend | tendance | MA |
| historical data | données historiques | MA✓ |
| climate data | données climatiques | new |
| rainfall, precipitation | précipitations | new; "rain" in plain sentences → pluie |
| temperature, mean temperature | température, température moyenne | LM |
| humidity, relative humidity | humidité, humidité relative | LM |
| weather | météo | new |
| simulated | simulé | new; simulated cases stay "cas simulés", never presented as real |
| synthetic, made-up, invented | synthétique, inventé | new; "synthetic data" → données synthétiques |
| short dataset; observation rows | ensemble de données court; lignes d’observation | new |
| busy / quiet week, zero week | semaine chargée / calme, semaine sans cas | new |
| dewpoint, grid cell, land cover, degree days, SST | point de rosée, cellule de grille, occupation du sol, degrés-jours, TSM | new |
| daily mean / lowest / highest | moyenne journalière, minimum / maximum du jour | new |
| summarise to a district | agréger par district | new |
| place names | Vientiane Capitale; Malawi zones Bas-Shire, Rive du lac, Hauts plateaux du Sud, Nord, Centre | new; « la zone {{zone}} » |

### Public health

| English | French | Note |
| --- | --- | --- |
| case, cases | cas | CC |
| reported (cases) | notifiés | new; "what was really reported" → ce qui a réellement été notifié; avoid *rapportés* |
| cases per 1,000 | cas pour 1 000 | CC |
| incidence | incidence | CC |
| population, per person | population, par personne | |
| outbreak | flambée; standalone label: flambée épidémique | MA✓/UI✓ |
| outbreak indicator | indicateur de flambée | MA |
| epidemic | épidémie | |
| endemic threshold, endemic channel | seuil endémique, canal endémique | UI✓ |
| threshold | seuil | MA✓ |
| signal | signal | MA✓; "raise a signal" → déclencher un signal |
| signal policy | politique de signaux | MA✓ |
| signal level, level | niveau de signal, niveau | MA✓ |
| required probability | probabilité requise | new |
| alert | alerte | LM; "alert policy" → politique d’alerte; "alerts raised" → alertes déclenchées |
| early warning | alerte précoce | new |
| surveillance | surveillance | |
| response actions | mesures de riposte | new (term used in African IDSR) |
| dengue, malaria, cholera | dengue, paludisme, choléra | |
| district health officer | responsable sanitaire de district | new |
| ministry of health | ministère de la Santé | |
| HMIS | SNIS (système national d’information sanitaire) | new |
| data manager, epidemiologist | gestionnaire de données, épidémiologiste | new |
| pathogen, vector-borne, water-borne | agent pathogène, à transmission vectorielle, d’origine hydrique | new |
| underreporting | sous-notification | new |
| unusually many cases; cases per {{people}} people | nombre de cas anormalement élevé; cas pour {{people}} personnes | new |
| peak incidence | pic d’incidence | new |

### Training sessions

| English | French | Note |
| --- | --- | --- |
| slide | diapositive | new |
| presentation, deck | présentation | new |
| session, webinar, workshop | session, webinaire, atelier | new |
| trainer | formateur | new |
| quiz, poll | quiz, sondage | new |
| leaderboard, points | classement, points | new |
| practice (after a session) | exercices pratiques | new; "Session 1 · Practice" → Session 1 · Exercices |
| demo | démonstration | new; « démo » in short labels |
| release, release notes | version, notes de version | new; "released 17 November" → publiée le 17 novembre |
| speaker notes | notes du présentateur | new |
| Take home | À retenir | new |
| goals | objectifs | new |
| step | étape | new |
| pick (verb) / the pick | choisir / le modèle choisi | new; never *sélectionner* in prose |
| answer | réponse | |
| Start page | Page d’accueil | LM |
| task (in a practice deck), practice set | exercice (Exercice 1), série d’exercices | new; not *tâche* (job); "Practice after Session 2" → Exercices après la session 2 |
| Try it; Check (noun); Quick check | Essayez; Vérification; Vérification rapide | new |
| hint (box in a task) | indice | new; « Indice pour trouver les données », "without the hints" → sans les indices; not *astuce* |
| self-paced | en autonomie | new |
| hold off (not make a prediction setup) | s’abstenir | new; "if you held off" → si vous vous êtes abstenu |
| Right. | Exact. | new; standalone quiz feedback → Bonne réponse. |
| Warm-up; Background (part) | Échauffement; Contexte | new |
| Compared (column); row | Comparaison; ligne | new |
| All (filter, axis) | Tous / Toutes, agreeing | new; "All 7" → Les 7 |
| Made on Chap | Réalisé sur Chap | new |
| Open full size | Ouvrir en taille réelle | new |
| eds. | dir. | new |
| common sense | bon sens | new |

## 3. Examples

| English | French |
| --- | --- |
| `<strong>A model should beat the baseline.</strong> If it does not, it is not worth its extra data and effort.` | `<strong>Un modèle doit faire mieux que le modèle de référence.</strong> Sinon, il ne vaut pas les données et l’effort en plus.` |
| `CRPS scores the whole forecast: all the predicted values, not only the middle line. Being sure only pays off when you are right.` | `Le CRPS note toute la prévision : toutes les valeurs prédites, pas seulement la ligne du milieu. Être sûr de soi n’est payant que si l’on a raison.` |
| `<strong>Further ahead is usually harder.</strong> More can happen between now and then that the model cannot know.` | `<strong>Plus on prévoit loin, plus c’est difficile.</strong> D’ici là, il peut se passer davantage de choses que le modèle ne peut pas savoir.` |
| `1 month ahead: median {{median}}, 80% band {{low}} to {{high}}, {{width}} cases wide.` | `1 mois à l’avance : médiane {{median}}, bande à 80 % de {{low}} à {{high}}, large de {{width}} cas.` |
| `The pretended now-point is the point in the past a backtest pretends to stand at. Chap evaluates with backtests. The price is the last row: fewer forecasts to score.` | `Le présent simulé est le moment du passé où un test rétrospectif fait comme s’il se trouvait. Chap évalue avec des tests rétrospectifs. Le prix à payer, c’est la dernière ligne : moins de prévisions à noter.` |
| `A signal policy turns each prediction into signals for someone to review. Optional.` | `Une politique de signaux transforme chaque prédiction en signaux qu’une personne examine. Facultatif.` |
| `Orange is what was reported. Blue is the median forecast, with the 50% and 80% prediction intervals around it. The case numbers are simulated.` | `L’orange montre ce qui a été notifié. Le bleu est la prévision médiane, entourée des intervalles de prédiction à 50 % et 80 %. Les nombres de cas sont simulés.` |
| `Pick the answer you think is right. If it is wrong, you can try again.` | `Choisissez la réponse qui vous semble juste. Si elle est fausse, vous pouvez réessayer.` |
