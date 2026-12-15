import { Callout, Card, Cards, Goals, Heading, i18n, N_, Note, Points, Quiz, Reveal, rich, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { CountDistributions, Ensemble, InputsToOutput, InputWindow, LogToCases, Pipeline, SplitForecast, WiderRange } from './Diagrams';
import { SeasonalSplit } from './SeasonalSplit';

// How four models make their forecasts, each from its own code (read in December 2026):
// - MSTL + AutoARIMA: chap-models/mstl_arima (chap_mstl_arima/model.py, config.py, MLproject).
// - MSTL multistep: knutdrand/mstl_multistep_model (README, MLproject, mstl_multistep/rf_residual.py).
// - Deep Auto Regressive: chap-models/chapkit_deep_auto_regressive_model (README, core/options.py, core/rnn_model.py,
//   core/transforms.py, core/distributions.py).
// - Timestral Malaria Facility: knutdrand/timestral_malaria_facility (README, forecast.py, main.py).
// Options and defaults named on the slides are those files' defaults. Scores from the READMEs are left out.
// The chart on the first MSTL slide is a simple seasonal average (decompose.ts), not MSTL's own output.

const TITLE = N_('How four models make their forecasts');
const LABEL = N_('Guide');
const SUMMARY = N_('How MSTL + AutoARIMA, MSTL multistep, Deep Auto Regressive and Timestral Malaria Facility turn case history into a probabilistic forecast, and what data each one needs.');

// Model names are the same in every language.
const MSTL_ARIMA = 'MSTL + AutoARIMA';
const MSTL_MULTISTEP = 'MSTL multistep';
const DEEP_AR = 'Deep Auto Regressive';
const TIMESTRAL = 'Timestral Malaria Facility';
const MODELS = [MSTL_ARIMA, MSTL_MULTISTEP, DEEP_AR, TIMESTRAL];
const PARTS = [...MODELS, N_('Side by side')];

/** MSTL multistep step by step; `changed` marks what differs from MSTL + AutoARIMA. */
const MULTISTEP = [
    { name: N_('MSTL'), text: N_('Takes out the seasonal pattern, as before.') },
    { name: N_('ARIMA'), text: N_('One order for all locations, (0, 1, 2) by default. Only the coefficients are fitted for each location.'), changed: true },
    { name: N_('Random forest'), text: N_('Corrects the ARIMA forecast, using covariates that ARIMA cannot see.'), changed: true },
    { name: N_('100 samples'), text: N_('Drawn from a range that is wider where the random forest is unsure.'), changed: true },
];

/** Where Timestral Malaria Facility comes from, and the only step that sees your data. */
const FOUNDATION = [
    { name: N_('Timestral-5M'), text: N_('A general model for time series from Mistral AI, trained beforehand.') },
    { name: N_('Fine-tuning'), text: N_('Trained further on simulated weekly malaria data, before it comes to Chap.') },
    { name: N_('Training in Chap'), text: N_('Only loads the model. Your data does not change it.'), changed: true },
    { name: N_('Forecast'), text: N_('Reads the history of a location and continues it.') },
];

/** The rows of the comparison table: a label, then one cell for each model in `MODELS`. */
const COMPARISON: [string, string, string, string, string][] = [
    [N_('Fitted to your data'), N_('Yes'), N_('Yes'), N_('Yes'), N_('No')],
    [N_('Covariates'), N_('None'), N_('Optional: climate, spraying'), N_('Rainfall, mean temperature and population'), N_('None')],
    [N_('Periods'), N_('Weekly or monthly'), N_('Weekly or monthly; spraying features monthly only'), N_('Weekly or monthly'), N_('Weekly')],
    [N_('Needs covariates for the forecast periods'), N_('No'), N_('When it uses covariates'), N_('Yes'), N_('No')],
    [N_('Where the range of values comes from'), N_('A normal distribution on the log scale'), N_('The same, widened by the random forest'), N_('Negative binomial distributions from five networks'), N_('Quantiles from the network')],
    [N_('Author-assessed status'), N_('Yellow'), N_('Yellow'), N_('Red'), N_('Red')],
];

export const presentation: Presentation = {
    slug: 'how-four-models-forecast',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={MODELS} />,
        },
        {
            title: N_('What you will be able to do'),
            content: () => (
                <>
                    <Heading title={i18n.t('What you will be able to do')} />
                    <Goals
                        items={[
                            i18n.t('Say in one sentence how each of the four models makes its forecast.'),
                            i18n.t('Say what data each model needs.'),
                            i18n.t('Say which models are fitted to your data and which are not.'),
                        ]}
                    />
                </>
            ),
        },

        // ---- MSTL + AutoARIMA ----
        {
            title: N_('A seasonal pattern and the rest'),
            part: 0,
            content: () => (
                <>
                    <Heading kicker={MSTL_ARIMA} title={i18n.t('A seasonal pattern and the rest')}
                        lede={i18n.t('MSTL splits the cases of each location into a pattern that repeats every year and what is left: trend and remainder.')} />
                    <SeasonalSplit />
                    <Note>{i18n.t('The scale is log(1 + cases), which the models work on: 2.4 is 10 cases, 4.6 is 100 cases. The cases shown by default are simulated. The pattern here is a simple average for each time of the year, to show the idea: MSTL smooths it and lets it change slowly over the years.')}</Note>
                </>
            ),
        },
        {
            title: N_('Two forecasts, added together'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={MSTL_ARIMA} title={i18n.t('Two forecasts, added together')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>The seasonal pattern is carried forward.</strong> The last cycle is repeated: 52 weeks or 12 months.')),
                            rich(i18n.t('<strong>The rest is forecast by AutoARIMA.</strong> For each location it tries several ARIMA models and picks one.')),
                            rich(i18n.t('<strong>The two are added</strong> and turned back from log(1 + cases) to cases.')),
                        ]}
                    />
                    <SplitForecast step={step} />
                    <Note>{i18n.t('In this chart the rest is only held at its recent level. The model forecasts it with AutoARIMA.')}</Note>
                </>
            ),
        },
        {
            title: N_('From one forecast to 100 samples'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={MSTL_ARIMA} title={i18n.t('From one forecast to 100 samples')} lede={i18n.t('Chap requires a probabilistic forecast: many possible values for each period.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>ARIMA gives a mean and an interval</strong> for each period ahead.')),
                            rich(i18n.t('<strong>The model draws 100 values</strong> from a normal distribution with that mean and spread, on the log scale.')),
                            rich(i18n.t('<strong>Each value is turned back to cases</strong>, and never goes below zero.')),
                        ]}
                    />
                    <LogToCases step={step} />
                    <Note>{i18n.t('The model uses no covariates: only past cases.')}</Note>
                </>
            ),
        },

        // ---- MSTL multistep ----
        {
            title: N_('The same start, with three changes'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={MSTL_MULTISTEP} title={i18n.t('The same start, with three changes')}
                        lede={i18n.t('It also splits off the seasonal pattern with MSTL and forecasts the rest with ARIMA.')} />
                    <Pipeline step={step} boxes={MULTISTEP} />
                </>
            ),
        },
        {
            title: N_('What the random forest reads'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={MSTL_MULTISTEP} title={i18n.t('What the random forest reads')}
                        lede={i18n.t('One forest for all locations predicts how far the ARIMA model was off.')} />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            {[
                                <Card key="climate" title={i18n.t('Climate anomalies')}>
                                    <p>{i18n.t('Each covariate with its own seasonal pattern removed, from 1 to 3 periods back by default. You can set the lags for each covariate.')}</p>
                                </Card>,
                                <Card key="history" title={i18n.t('Recent history')}>
                                    <p>{i18n.t('The last 3 values of the series without its seasonal pattern. Where they are not reported yet, the ARIMA forecast fills in.')}</p>
                                </Card>,
                                <Card key="location" title={i18n.t('The location')}>
                                    <p>{i18n.t('One column for each location, so the shared forest knows which one it is looking at.')}</p>
                                </Card>,
                                <Card key="irs" title={i18n.t('Spraying, if you set it up')}>
                                    <p>{i18n.t('Features made from a column of indoor residual spraying (IRS) campaigns, such as time since the last campaign. Off until you name the column.')}</p>
                                </Card>,
                            ]}
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('A wider range where the trees disagree'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={MSTL_MULTISTEP} title={i18n.t('A wider range where the trees disagree')} />
                    <WiderRange step={step >= 2 ? 2 : 1} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>The correction is one number.</strong> By itself it moves the forecast and leaves the range as ARIMA made it.')),
                            rich(i18n.t('<strong>The trees of the forest each give their own correction.</strong> How much they disagree says how unsure the correction is.')),
                            rich(i18n.t('<strong>That disagreement is added to the spread</strong> before the 100 samples are drawn.')),
                        ]}
                    />
                    {step >= 3 && <Callout><p className="hfm-formula">{i18n.t('variance of the forecast = variance from ARIMA + 0.5 × variance between the trees')}</p></Callout>}
                </>
            ),
        },

        // ---- Deep Auto Regressive ----
        {
            title: N_('A neural network that reads a window of history'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={DEEP_AR} title={i18n.t('A neural network that reads a window of history')} lede={i18n.t('Each network is recurrent (GRU) and is trained on all locations together.')} />
                    <InputWindow />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>It reads the last 36 periods</strong> by default. For weekly data, 52 is recommended.')),
                            rich(i18n.t('<strong>For each period it gets</strong> the cases, as log(1 + cases), and rainfall, mean temperature and population. You can add more covariates.')),
                            rich(i18n.t('<strong>It also gets the time of year and the location.</strong> For each location the network learns a small set of numbers of its own.')),
                            rich(i18n.t('<strong>It needs the covariates for the forecast periods too</strong>, so Chap has to give it future weather.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('A distribution of counts for every period ahead'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={DEEP_AR} title={i18n.t('A distribution of counts for every period ahead')} />
                    <CountDistributions />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>The output is a negative binomial distribution</strong> for each period ahead: a distribution of whole numbers that can be wider than a Poisson.')),
                            rich(i18n.t('<strong>Training makes the reported cases likely</strong> under those distributions. Periods with no reported count are skipped.')),
                            rich(i18n.t('<strong>The samples are drawn from the distributions</strong>, so they are counts already.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Five networks, one forecast'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={DEEP_AR} title={i18n.t('Five networks, one forecast')} />
                    <Ensemble step={step} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Five networks are trained</strong>, each from a different random start.')),
                            rich(i18n.t('<strong>Each gives its own samples</strong>, and all the samples are put together into one forecast.')),
                            rich(i18n.t('<strong>Where the networks disagree, the range gets wider.</strong>')),
                        ]}
                    />
                    <Note>{i18n.t('Training five networks takes time: 400 rounds through the data for each by default, and 1000 are recommended for weekly data.')}</Note>
                </>
            ),
        },

        // ---- Timestral Malaria Facility ----
        {
            title: N_('A foundation model: nothing is fitted to your data'),
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={TIMESTRAL} title={i18n.t('A foundation model: nothing is fitted to your data')} />
                    <Pipeline step={step} boxes={FOUNDATION} />
                </>
            ),
        },
        {
            title: N_('Fine-tuned on simulated data only'),
            part: 3,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={TIMESTRAL} title={i18n.t('Fine-tuned on simulated data only')} lede={i18n.t('Before it came to Chap, the general model was trained further on weekly malaria data from a simulator.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>1,500 simulated countries</strong>, each with 8 districts and 240 health facilities in all.')),
                            rich(i18n.t('<strong>Each district has a season</strong>, with its peak anywhere in the year, and anomalies that last for months.')),
                            rich(i18n.t('<strong>The facilities report with the usual problems</strong>: missed weeks, outages, late starts, closures, stockouts, shifts in level and outliers.')),
                        ]}
                    />
                    <Note>{i18n.t('No real case counts were used in the fine-tuning.')}</Note>
                </>
            ),
        },
        {
            title: N_('What it reads and what it returns'),
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={TIMESTRAL} title={i18n.t('What it reads and what it returns')} />
                    <InputsToOutput
                        step={step}
                        inputs={[
                            <p key="own">{rich(i18n.t('<strong>The cases of the location</strong>: the last 256 weeks. A week with no count is read as zero.'))}</p>,
                            <p key="parent">{rich(i18n.t('<strong>The other locations with the same parent</strong>, added up: such as the rest of the district.'))}</p>,
                            <p key="year">{rich(i18n.t('<strong>The time of year</strong> of each week.'))}</p>,
                        ]}
                        model={<p>{rich(i18n.t('<strong>Timestral-5M</strong>, fine-tuned'))}</p>}
                        output={<p>{rich(i18n.t('<strong>21 quantiles for each week ahead</strong>, never above 10 times the highest count in the history of the location. Chap gets them as 100 values.'))}</p>}
                    />
                    <Note>{i18n.t('If the data names no parent, the second input is the total of all other locations. The model takes no weather or population, and was fine-tuned and scored 12 weeks ahead.')}</Note>
                </>
            ),
        },

        // ---- Side by side ----
        {
            title: N_('The four models side by side'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('The four models side by side')} />
                    <table className="hfm-table">
                        <thead>
                            <tr>
                                <th />
                                {MODELS.map(model => <th key={model} scope="col">{model}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {COMPARISON.map(([label, ...cells]) => (
                                <tr key={label}>
                                    <th scope="row">{i18n.t(label)}</th>
                                    {cells.map((cell, index) => <td key={MODELS[index]}>{i18n.t(cell)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Note>{i18n.t('The author sets the status. Yellow: ready for more rigorous testing on diverse data. Red: a highly experimental prototype, not validated.')}</Note>
                </>
            ),
        },
        {
            title: N_('Check: which models can run'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Check: which models can run')} />
                    <Quiz
                        question={i18n.t('Your dataset has weekly cases for each health facility and no climate or population data. Which of the four models can run on it?')}
                        options={[
                            { label: i18n.t('All four'), explanation: i18n.t('One of them requires rainfall, mean temperature and population.') },
                            { label: i18n.t('All except Deep Auto Regressive'), correct: true, explanation: i18n.t('Deep Auto Regressive requires rainfall, mean temperature and population. The two MSTL models run on past cases alone, and Timestral Malaria Facility needs no covariates.') },
                            { label: i18n.t('Only Timestral Malaria Facility'), explanation: i18n.t('It can, but it is not the only one: look at the covariates row again.') },
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 4,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            rich(i18n.t('<strong>MSTL + AutoARIMA</strong> repeats the seasonal pattern and forecasts the rest with ARIMA, from past cases alone.')),
                            rich(i18n.t('<strong>MSTL multistep</strong> does the same with one ARIMA order for all locations, and a random forest that corrects the forecast from covariates.')),
                            rich(i18n.t('<strong>Deep Auto Regressive</strong> trains five neural networks on all locations, with weather and population, and puts their samples together.')),
                            rich(i18n.t('<strong>Timestral Malaria Facility</strong> is fine-tuned beforehand on simulated data and only reads your history.')),
                        ]}
                    />
                </>
            ),
        },
    ],
};
