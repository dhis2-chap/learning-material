import { Callout, Card, Cards, Heading, i18n, N_, Note, Points, reuseSlides, rich, SectionSlide, Takeaways, takeSlides, TitleSlide, type Presentation, type Slide } from '@learning-material/deck';
import { presentation as backtestParameters } from '@learning-material/backtest-parameters/slides';
import { presentation as seminarDecisions } from '@learning-material/seminar-decisions/slides';
import { evaluationSlide, EXAMPLE, modelName, percent, THAILAND_NOTE } from '@learning-material/session-3/selection-bias';
import { backtestAgainstActual, latestForecast } from '@learning-material/slides';
import { whatAModelGives } from './whatAModelGives';

// The forecast charts are Chap forecasts and backtests, as in the webinar series: the library slides show this deck's
// snapshot (prediction setup 2 on master, simulated weekly dengue), and the slides taken from seminar-decisions show
// its own snapshot of the same setup. The backtest diagram of backtest-parameters has no data.

const TITLE = N_('Evaluating forecasting models on routine health data');
const LABEL = N_('Why Chap');
const SUMMARY = N_('Chap evaluates every forecasting model in the same way, and puts the evaluated model into routine use in DHIS2.');
const PARTS = [N_('Why a model must be checked'), N_('Evaluating any model in the same way'), N_('Metrics, scenarios and routine use'), N_('Sharing modeling ideas')];
const MARKETPLACE = 'https://chap-marketplace.dhis2.org';
const LEARN_MODELLING = 'https://dhis2-chap.github.io/chap-core/external_models/learn_modelling/';

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={i18n.t(question)} />,
});

const QUESTIONS = [
    N_('<strong>Where</strong> will cases rise in the coming months?'),
    N_('<strong>When</strong> should we act: spray, stock medicines, send staff?'),
    N_('<strong>Which districts</strong> should come first when resources are limited?'),
    N_('<strong>What if</strong> rainfall, or an intervention, changes?'),
];

const METHODS = [
    N_('<strong>Simple rules</strong>, such as the median of the cases in the same season of earlier years'),
    N_('<strong>Bayesian regression</strong>, such as hierarchical models fitted with INLA'),
    N_('<strong>Machine learning</strong>, such as random forests or deep learning'),
    N_('<strong>Mechanistic or simulation models</strong>, fitted to the data'),
    N_('<strong>Models that are not fitted at all</strong>, run with parameters from the literature'),
    N_('<strong>Automatic model selection</strong>, such as hyperparameter optimization or Bayesian model selection'),
];

export const presentation: Presentation = {
    slug: 'evaluating-models-malaria',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },

        // Part 1 ----------------------------------------------------------------------------------------------------
        section(0, N_('Why must a model be checked before we trust what it says about the future?')),
        {
            title: N_('Questions a health programme asks about the future'),
            part: 0,
            steps: QUESTIONS.length,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Questions a health programme asks about the future')} />
                    <Points step={step} items={[...QUESTIONS.map(q => <>{rich(i18n.t(q))}</>), <>{i18n.t('Each answer comes from a model, so we need to know how good that model is.')}</>]} />
                </>
            ),
        },
        {
            title: N_('Judging a model on HMIS data is hard'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Judging a model on HMIS data is hard')} lede={i18n.t('It is easy to get it wrong, and to believe a model is better than it is.')} />
                    <Points
                        step={step}
                        items={[
                            <>{rich(i18n.t('<strong>Short series:</strong> a few years of monthly or weekly data, so only a few seasons to learn from and to test on.'))}</>,
                            <>{rich(i18n.t('<strong>Changing data:</strong> reporting, testing and interventions change over the years.'))}</>,
                            <>{rich(i18n.t('<strong>Looking ahead by mistake:</strong> a test that lets the model see data from after the time it forecasts from makes it look better than it is.'))}</>,
                            <>{rich(i18n.t('<strong>Picking the best of many:</strong> try enough models and one will score well by chance.'))}</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 2 ----------------------------------------------------------------------------------------------------
        section(1, N_('How can very different models be judged in the same way?')),
        {
            title: N_('What a model is here'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('What a model is here')} lede={i18n.t('Chap asks two things of a model: that it runs automatically, and that it gives probabilistic forecasts.')} />
                    <div className="flow">
                        <div className="flow-step"><p><strong>{i18n.t('Historical data')}</strong></p><p>{i18n.t('Cases, and covariates such as rainfall and temperature')}</p></div>
                        <span className="flow-arrow" aria-hidden>→</span>
                        <div className="flow-step flow-step-rule"><p><strong>{i18n.t('The model')}</strong></p><p>{i18n.t('Runs with no person in the loop')}</p></div>
                        <span className="flow-arrow" aria-hidden>→</span>
                        <div className="flow-step"><p><strong>{i18n.t('Probabilistic forecasts')}</strong></p><p>{i18n.t('A range of possible case numbers for each period ahead')}</p></div>
                    </div>
                    <Note>{i18n.t('The forecasts in this presentation come from Chap’s demo server: simulated weekly dengue cases in provinces of Laos.')}</Note>
                </>
            ),
        },
        ...reuseSlides([latestForecast], 1),
        {
            title: N_('Many methods fit that definition'),
            part: 1,
            steps: METHODS.length,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Many methods fit that definition')} />
                    <Points step={step} items={[...METHODS.map(m => <>{rich(i18n.t(m))}</>), <>{i18n.t('All of them can, and should, be evaluated in the same way.')}</>]} />
                </>
            ),
        },
        {
            title: N_('Models in any language, through one interface'),
            part: 1,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Models in any language, through one interface')} lede={i18n.t('Each model runs in its own environment, usually a Docker container, and Chap talks to all of them in the same way.')} />
                    <Points
                        step={step}
                        items={[
                            <>{i18n.t('A model written in R, Python or another language is trained, makes forecasts and is scored in exactly the same way.')}</>,
                            <>{i18n.t('So the results of very different methods can be put side by side.')}</>,
                        ]}
                    />
                </>
            ),
        },
        ...takeSlides(backtestParameters, ['What a backtest does'], 1),
        ...reuseSlides([backtestAgainstActual], 1),
        {
            title: N_('Scores are read against baseline models'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Scores are read against baseline models')} />
                    <Callout>
                        <p>{i18n.t('A baseline model follows a simple rule and uses only past cases. Chap runs the baselines with no setup, so there is always something to compare with. A model that does not beat them should not be used for forecasts.')}</p>
                    </Callout>
                </>
            ),
        },

        // The team's unpublished research (as in Session 3, see its custom-data): six models on monthly dengue per
        // province in Thailand, compared with the seasonal shift persistence baseline, drawn with the Modeling App's
        // evaluation table and its selection bias (chap-core 2.9.0 and Modeling App 7.7.0, released 2026-12-07).
        evaluationSlide({
            title: N_('Models compared with the baseline in the Modeling App'),
            lede: () => i18n.t('An evaluation from the team’s research, as the Modeling App shows it.'),
            example: EXAMPLE,
            nameOf: modelName,
            steps: [
                () => i18n.t('One row per model, scored on the same {{splits}} split points. Lower CRPS is better.', { splits: EXAMPLE.splits }),
                () => i18n.t('Compared with the baseline model: green is better, red is worse. The best is {{gain}} better.', { gain: percent(EXAMPLE.validationValue) }),
                () => rich(i18n.t('The selection bias: how much of the best model’s lead is expected to be luck. <strong>Report the expected number.</strong>')),
            ],
            note: () => i18n.t(THAILAND_NOTE),
            plots: false,
        }),

        // Part 3 ----------------------------------------------------------------------------------------------------
        section(2, N_('Does the model work for the decision we will use it for?')),
        {
            title: N_('Metrics chosen for the decision'),
            part: 2,
            steps: 1,
            content: ({ step }) => (
                <div>
                    <Heading title={i18n.t('Metrics chosen for the decision')} lede={i18n.t('Metrics in Chap are plugins, so a model can be scored for the use it will be put to. Two examples:')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Ranking org units')}>
                            <p>{i18n.t('Do the districts or facilities with the most cases per person come first in the forecast too? For deciding where limited resources go. Needs population data.')}</p>
                        </Card>
                        <div className={step < 1 ? 'reveal-hidden' : undefined} aria-hidden={step < 1 || undefined}>
                            <Card title={i18n.t('Signals against a threshold')}>
                                <p>{i18n.t('When cases went above the outbreak threshold, was there a signal? And how many signals were false alarms?')}</p>
                            </Card>
                        </div>
                    </Cards>
                </div>
            ),
        },
        ...takeSlides(seminarDecisions, ['The forecast and the thresholds', 'Demo: rank the org units of the forecast'], 2),
        {
            title: N_('Exploring scenarios with a model'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Exploring scenarios with a model')} lede={i18n.t('What if rainfall, or an intervention, changes?')} />
                    <Points
                        step={step}
                        items={[
                            <>{i18n.t('The model is trained once, then forecasts twice: with the real covariates and with a changed copy of them.')}</>,
                            <>{i18n.t('The difference between the two forecasts is the effect of the scenario, as the model sees it.')}</>,
                            <>{i18n.t('An intervention can only be part of a scenario if the model takes it as a covariate.')}</>,
                            <>{rich(i18n.t('<strong>Take extra care:</strong> a backtest checks that forecasts match what happened. It does not check that the model gets the effect of a change right. A model can forecast well and still respond to a change in the wrong way.'))}</>,
                        ]}
                    />
                    <Note>{i18n.t('Today this runs from Chap’s command line, not in the Modeling App.')}</Note>
                </>
            ),
        },
        {
            title: N_('From an evaluation to routine use in DHIS2'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('From an evaluation to routine use in DHIS2')} lede={i18n.t('The forecasts come from the same configured model that was evaluated.')} />
                    <Points
                        step={step}
                        items={[
                            <>{rich(i18n.t('A <strong>prediction setup</strong> is made from an evaluation and keeps its configured model, org units and data sources.'))}</>,
                            <>{i18n.t('It makes new forecasts from the latest data in DHIS2, by hand or on a schedule. A schedule needs a separate scheduler to be running.')}</>,
                            <>{i18n.t('The forecasts can be written to DHIS2 data elements and shown on dashboards next to the reported cases.')}</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Learn one evaluation framework'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Learn one evaluation framework')} />
                    <Callout>
                        <p>{i18n.t('Because every model is evaluated in the same way, you only need to learn how that evaluation works, what it shows and where it can mislead you. Then you can judge the forecasts of any model.')}</p>
                    </Callout>
                </>
            ),
        },
        // Part 4 ----------------------------------------------------------------------------------------------------
        // Timestral: chap-marketplace models/chapkit_timestral_tsfm.yaml (tested on monthly dengue per province in Laos,
        // Thailand and Vietnam), then the team's malaria work (timestral-spatial, timestral-malaria) and the fine-tuned
        // Timestral Malaria Facility (guides/how-four-models-forecast). No numbers: the malaria results are unpublished.
        section(3, N_('Why share a model when you find one that works?')),
        {
            title: N_('Models that work on this kind of data are hard to find'),
            part: 3,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Models that work on this kind of data are hard to find')} />
                    <Points
                        step={step}
                        items={[
                            <>{i18n.t('Short, gappy series of routine health data are not what most forecasting methods were made for.')}</>,
                            <>{i18n.t('A method that works well elsewhere may not beat the baselines here. Each idea has to be tried and evaluated.')}</>,
                            <>{rich(i18n.t('So when someone finds a model that works, <strong>sharing it saves everyone else the search</strong>.'))}</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Example: Timestral, from dengue to malaria'),
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Example: Timestral, from dengue to malaria')} lede={i18n.t('Timestral is a general forecasting model from Mistral AI, trained beforehand on many time series.')} />
                    <Points
                        step={step}
                        items={[
                            <>{rich(i18n.t('<strong>Dengue:</strong> it was put into Chap and tested on monthly dengue cases per province in Laos, Thailand and Vietnam, where it did well.'))}</>,
                            <>{rich(i18n.t('<strong>Shared:</strong> it was listed on the Chap Model Marketplace, so anyone can run it on their own data.'))}</>,
                            <>{rich(i18n.t('<strong>Malaria:</strong> tried on malaria data, it turned out to work well there too.'))}</>,
                            <>{rich(i18n.t('<strong>Built on:</strong> this led to new models trained further on simulated malaria data, such as Timestral Malaria Facility.'))}</>,
                        ]}
                    />
                    <Note>{i18n.t('From the team’s research, not yet published.')}</Note>
                </>
            ),
        },
        {
            title: N_('The Chap Model Marketplace'),
            part: 3,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={'chap-marketplace.dhis2.org'} title={i18n.t('The Chap Model Marketplace')} lede={i18n.t('A catalog of models that run in Chap, where anyone can share a model.')} />
                    <Points
                        step={step}
                        items={[
                            <>{i18n.t('Each model has a page with its authors, its version, its license and how to add it to Chap.')}</>,
                            <>{i18n.t('Verified means its code was reviewed and checked to run in Chap. It says nothing about how good its forecasts are.')}</>,
                            <>{rich(i18n.t('Evaluate a shared model on your own data, next to the baselines, before you use it. See <link>the marketplace</link>.'), { link: <a href={MARKETPLACE} /> })}</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Learning material for modeling'),
            part: 3,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Learning material for modeling')} lede={i18n.t('For people who want to try their own ideas.')} />
                    <Points
                        step={step}
                        items={[
                            <>{i18n.t('Hands-on tutorials in Python and R, from simple models to models of space and time, for climate-sensitive diseases.')}</>,
                            <>{i18n.t('Chap takes care of the data, the evaluation and the link to DHIS2, so a modeler can focus on the model.')}</>,
                            <>{rich(i18n.t('A new model is evaluated in the same way as the shared ones, so it is easy to see whether it adds something. See <link>Learn modelling</link> in the Chap documentation.'), { link: <a href={LEARN_MODELLING} /> })}</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            i18n.t('A forecast is only useful if the model behind it has been shown to work.'),
                            i18n.t('Chap backtests every model in the same way, and reads the scores against baseline models.'),
                            i18n.t('Metrics can match the decision: ranking org units, or signals against a threshold.'),
                            i18n.t('Scenario results need extra care: a backtest does not check them.'),
                            i18n.t('A prediction setup puts the evaluated configured model into routine use in DHIS2.'),
                            i18n.t('Models that work on this kind of data are hard to find: share them on the Chap Model Marketplace.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Next step'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Next step')} />
                    <Callout>
                        <p>{i18n.t('Evaluate models on your own data in the Modeling App, with the baselines next to them, and look at the metrics for the decision you want to support.')}</p>
                    </Callout>
                </>
            ),
        },
        whatAModelGives,
    ],
};
