import { Callout, Goals, Heading, i18n, N_, Note, Points, Quiz, rich, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import {
    CLIMATE_SELECTION, COUNTRY_MEAN_PEAK, CURVES, DISTRICTS, EIGHT, EIGHT_RIDGE, FLAT_PERIOD, FLEXIBLE_RIDGE, ONE, one, SEASON_COUNT, SEASON_LEFT_OUT, SEASON_MEANS, signed,
    NESTED_R2,
} from './data';
import {
    CandidateLines, CountryLine, CurveFits, CvRounds, LINE_MEASURES, ManyModels, Metric, MonthlySpread, NESTED_STEPS, NestedRounds, ROUND_SEASONS, ScoreBars, SeasonPeaks, SELECTION_STEPS, SelectionRounds,
} from './slides/StatViews';
import { CurvePredict, ErrorBars, ErrorShares, ErrorSpread, ForestView, KIND_STEPS, NestedKinds, PoissonFit, PoissonScores, RSquaredPlots, SamplePredict, TreeDiagram, UncertaintyScores } from './slides/MoreViews';
import { ZoneCases, ZoneErrors, ZoneRanges } from './slides/ZoneViews';
import { ErrorsTry, MetricTry, TRY_AT } from './slides/MetricTry';
import './slides/plot.css';

// The session before Part 1 of the seminar on models and evaluation. It takes three steps (training, predicting,
// validating) through one kind of model after another: a straight line, a curve, a line with uncertainty, Poisson
// regression, several covariates, and machine learning, and ends with nested cross-validation for the choices made
// on the way. The example is real data: the peak incidence of each malaria season in Malawi as a whole, with
// rainfall and temperature summed up over 1 to 12 months (see data.ts for the source and credits). What is said
// about Chap's modeling packages is from their code: `family = "nbinomial"` in ewars_template's predict.R; the
// logarithm and the random forest in the READMEs of mstl_arima and mstl_multistep_model.

const TITLE = N_('From linear regression to the models in Chap');
const LABEL = N_('Preparation');
const SUMMARY = N_('Training, predicting and validating, for one kind of model after another: from a straight line to machine learning, and how the choices between them are tested.');
const PARTS = [N_('Plan and example'), N_('A straight line'), N_('A curve'), N_('Uncertainty'), N_('Counts'), N_('Several covariates'), N_('Machine learning'), N_('Nested cross-validation')];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={i18n.t(question)} />,
});

// Set when the module loads, so marked with N_ and translated where shown: rich(i18n.t(item)).
const PLAN = [
    N_('<strong>Simple linear regression:</strong> one covariate, a straight line.'),
    N_('<strong>Non-linear regression:</strong> a curve instead of a line.'),
    N_('<strong>With uncertainty:</strong> a range of possible values instead of one.'),
    N_('<strong>Poisson regression:</strong> a model made for counts.'),
    N_('<strong>Several covariates:</strong> choosing between them, and regularization.'),
    N_('<strong>Machine learning:</strong> the model finds covariates and shapes itself.'),
    N_('<strong>Nested cross-validation:</strong> testing the choices we made along the way.'),
];

const ASSUMPTIONS = [
    N_('The relation is a <strong>straight line</strong>.'),
    N_('The errors around the line follow a <strong>normal distribution</strong>.'),
    N_('The <strong>spread</strong> of the errors is the same everywhere.'),
    N_('The errors are <strong>independent</strong> of each other.'),
];

const SUMMARY_ROWS = [
    [N_('Training'), N_('Find the line with the smallest squared errors'), N_('A model is trained on the history of cases and climate. Part 1 shows how')],
    [N_('Predicting'), N_('Read the value off the line'), N_('A forecast: many possible values for each period ahead')],
    [N_('Validating'), N_('R squared on seasons not used in training'), N_('Backtesting: forecast from earlier points in the history and compare with what was reported')],
    [N_('Uncertainty'), N_('Samples around the line, judged by CRPS and the Winkler score'), N_('The possible values of the forecast give the range. CRPS judges it')],
    [N_('Count data'), N_('Poisson regression: the right shape, far too little spread'), N_('CHAP-EWARS uses the negative binomial. The MSTL modeling packages forecast the logarithm of the cases')],
    [N_('Several covariates and machine learning'), N_('Model selection, ridge, a tree and a random forest'), N_('Some modeling packages use machine learning, such as a random forest')],
    [N_('Testing'), N_('Nested cross-validation: the choice of model is tested too'), N_('The same care when many models are evaluated. Part 4 comes back to it')],
];

/** Eight covariates, their eight squares and the 28 products of two of them. */
const WITH_SQUARES_AND_PRODUCTS = FLEXIBLE_RIDGE.covariates;

export const presentation: Presentation = {
    slug: 'seminar-statistics',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('Seminar on models and evaluation · {{label}}', { label: i18n.t(LABEL) })} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('What you will be able to do after the seminar'),
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('The whole seminar')} title={i18n.t('By the end of the seminar you can…')} />
                    <Goals
                        step={step}
                        items={[
                            rich(i18n.t('Judge the <strong>evaluations of several models</strong> and decide which of them, if any, to use for prediction.')),
                            rich(i18n.t('Say <strong>how good</strong> the model can be expected to be at a given task.')),
                            rich(i18n.t('Make sure it works <strong>as well in practice</strong> as it did in the evaluation.')),
                        ]}
                    />
                </>
            ),
        },

        // Part 0: the plan and the example ---------------------------------------------------------------------------
        section(0, N_('What does the seminar ask of you, and where does this session start?')),
        {
            title: N_('What the seminar will ask of you'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('What the seminar will ask of you')} lede={i18n.t('Some of the ideas are advanced.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Probabilistic metrics</strong>, such as CRPS and log-CRPS.')),
                            rich(i18n.t('<strong>Multiple comparisons</strong>, or multiple testing: what happens when many models are tried.')),
                            rich(i18n.t('Reading <strong>evaluation plots</strong>.')),
                            rich(i18n.t('Models for data that is spread over <strong>both places and time</strong>.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('This session starts with simpler problems'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('This session starts with simpler problems')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('The models in Chap forecast case counts for several periods ahead, as a range of values. In statistical terms: <strong>probabilistic, multi-horizon time series models for count data</strong>.')),
                            rich(i18n.t('Regression and classification are <strong>simpler problems</strong> that you know.')),
                            rich(i18n.t('We use them to show what is <strong>the same</strong> for the models in Chap, and what is <strong>different</strong>.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('The plan: train, predict, validate, for one model after another'),
            part: 0,
            steps: 6,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('The plan: train, predict, validate, for one model after another')} lede={i18n.t('Three steps come back in every part. Together they are the backbone for the concepts used in Chap.')} />
                    <Points
                        step={step}
                        items={PLAN.map(item => rich(i18n.t(item)))}
                    />
                </>
            ),
        },
        {
            title: N_('The example: the peak of each malaria season'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('The example: the peak of each malaria season')} lede={i18n.t('For each district of Malawi and each season we take the incidence in the peak month. The mean over the {{districts}} districts gives one number for the country and the season.', { districts: DISTRICTS.length })} />
                    <SeasonPeaks />
                    <Note>{i18n.t('The regressions in this session are simple ones, made for teaching. They are not results about malaria in Malawi.')}</Note>
                </>
            ),
        },
        {
            title: N_('The covariates: weather before the peak'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('The covariates: weather before the peak')} lede={i18n.t('Climate data can be summed up over a month or over a year. Each season gets rainfall and temperature over 1, 3, 6 and 12 months. The {{season}} season is left out, because its reported curve has no peak.', { season: SEASON_LEFT_OUT })} />
                    <CountryLine show="points" />
                </>
            ),
        },

        // Part 1: simple linear regression ---------------------------------------------------------------------------
        section(1, N_('What does a model do when it is trained, when it predicts, and when it is validated?')),
        {
            title: N_('Training: finding the best line'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Training: finding the best line')} lede={i18n.t('With one covariate the line is easy to see. With two it is a flat surface over the two. With more it works the same way, though nobody can draw it.')} />
                    <CountryLine show="line" />
                </>
            ),
        },
        {
            title: N_('The best line has the smallest squared errors'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('The best line has the smallest squared errors')} lede={i18n.t('The error of a season is how far its point lies from the line. Training squares the errors and makes their sum as small as it can, so large errors count more.')} />
                    <CountryLine show="errors" />
                </>
            ),
        },
        {
            title: N_('Predicting: reading a value off the line'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Predicting: reading a value off the line')} lede={i18n.t('A new season comes with its own covariates. The prediction is the place on the fitted line for those values.')} />
                    <CountryLine show="predict" />
                </>
            ),
        },
        {
            title: N_('Validating with RMSE: large errors count more'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating with RMSE: large errors count more')} lede={i18n.t('Are the predictions close to the real values? For the line through the {{seasons}} seasons, measured on the training data for now. The mean peak is {{peak}} cases per 1,000.', { seasons: SEASON_MEANS.length, peak: one(COUNTRY_MEAN_PEAK) })} />
                    <ErrorBars measure="rmse" />
                </>
            ),
        },
        {
            title: N_('Validating with MAE: every error counts by its size'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating with MAE: every error counts by its size')} lede={i18n.t('The same errors, without squaring them.')} />
                    <ErrorBars measure="mae" />
                </>
            ),
        },
        {
            title: N_('The same errors, counted two ways'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('The same errors, counted two ways')} lede={i18n.t('Each season is coloured by its share of the whole error. Squaring moves the weight to the few seasons far from the line.')} />
                    <ErrorShares />
                </>
            ),
        },
        {
            title: N_('MAE and RMSE when the largest error changes'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('MAE and RMSE when the largest error changes')} lede={i18n.t('The errors of the line for the seasons. Make the largest one smaller or larger: MAE follows a little, RMSE much more.')} />
                    <ErrorsTry />
                </>
            ),
        },
        {
            title: N_('Validating with R squared: how much better than guessing the mean'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating with R squared: how much better than guessing the mean')} />
                    <RSquaredPlots />
                </>
            ),
        },
        {
            title: N_('Three ways to work out R squared'),
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Three ways to work out R squared')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>On the training data.</strong> How well the model fits the rows it was trained on. This is biased: the model has already seen the answers.')),
                            rich(i18n.t('<strong>Adjusted R squared.</strong> A correction for the number of covariates. It takes knowing exactly how the model works, so it exists for linear regression and few other models.')),
                            rich(i18n.t('<strong>On data not used in training</strong> (cross-validation). Leave one season out, train on the rest, predict the season left out, and repeat for every season. This is the one that matters most for us.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Why squared errors: what linear regression assumes'),
            part: 1,
            steps: ASSUMPTIONS.length,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Why squared errors: what linear regression assumes')} />
                    <Points step={step} items={ASSUMPTIONS.map(item => rich(i18n.t(item)))} />
                    {step >= ASSUMPTIONS.length && (
                        <Callout><p>{i18n.t('If these hold, the line with the smallest squared errors is also the line that makes the observed data most probable: the maximum likelihood fit. That is why training uses squared errors, and why the RMSE is the natural measure for this model.')}</p></Callout>
                    )}
                </>
            ),
        },

        // Part 2: non-linear regression ------------------------------------------------------------------------------
        section(2, N_('What if the relation is not a straight line?')),
        {
            title: N_('Training: a curve instead of a line'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Training: a curve instead of a line')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('The strong assumptions belong to linear regression, not to regression as such. A covariate can act along a <strong>curve</strong>.')),
                            rich(i18n.t('A linear regression can hold a curve with <strong>new covariates</strong>: the square of the temperature, its cube, and higher powers.')),
                            rich(i18n.t('<strong>Training is the same:</strong> the curve with the smallest squared errors. The degree says how much it may bend.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Predicting: reading a value off the curve'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Predicting: reading a value off the curve')} lede={i18n.t('A curve of degree 4 on the same seasons: the temperature and its powers up to the fourth as covariates.')} />
                    <CurvePredict />
                </>
            ),
        },
        {
            title: N_('Validating: a more flexible curve is better on the training data, worse on new seasons'),
            part: 2,
            steps: CURVES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Validating: a more flexible curve is better on the training data, worse on new seasons')} lede={i18n.t('The same {{seasons}} seasons. A curve of higher degree adds the square, the cube and higher powers of the temperature as covariates, so it can bend more.', { seasons: SEASON_MEANS.length })} />
                    <CurveFits step={step} />
                </>
            ),
        },
        {
            title: N_('Cross-validation round by round, for the curve of degree 6'),
            part: 2,
            steps: ROUND_SEASONS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Cross-validation round by round, for the curve of degree 6')} lede={i18n.t('In each round one season is left out, the curve is fitted to the others, and it predicts the season it has not seen. The errors of all the rounds together give the R squared on unseen seasons.')} />
                    <CvRounds step={step} />
                </>
            ),
        },

        // Part 3: uncertainty ----------------------------------------------------------------------------------------
        section(3, N_('How sure is the model, and how do we judge whether it is right about that?')),
        {
            title: N_('Linear regression gives a range around the line'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Linear regression gives a range around the line')} lede={i18n.t('Normal errors with the same spread everywhere are built into the model, so an estimate of the uncertainty comes with it: a range for any share of the outcomes we ask for.')} />
                    <CountryLine show="range" />
                </>
            ),
        },
        {
            title: N_('Two simple ways to sample from the predictive distribution'),
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Two simple ways to sample from the predictive distribution')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('A prediction with uncertainty is a <strong>distribution</strong>: all the values the outcome may take, and how likely each is. In practice it is often given as <strong>samples</strong>.')),
                            rich(i18n.t('<strong>Way 1, normal errors:</strong> the value on the line plus a draw from a normal distribution with the spread of the training errors.')),
                            rich(i18n.t('<strong>Way 2, the errors themselves:</strong> the value on the line plus one of the training errors, drawn at random.')),
                            i18n.t('Both are simple. Neither counts the uncertainty in the line itself, so with few seasons the ranges are a little too narrow.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Training: the line and the spread of its errors'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Training: the line and the spread of its errors')} />
                    <ErrorSpread />
                </>
            ),
        },
        {
            title: N_('Predicting: many possible values instead of one'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Predicting: many possible values instead of one')} />
                    <SamplePredict />
                </>
            ),
        },
        {
            title: N_('Validating: what makes a range good'),
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Validating: what makes a range good')} lede={i18n.t('RMSE and R squared judge only the middle of the prediction. For both scores below, lower is better.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Calibration:</strong> a range said to hold 80% of the outcomes holds about 80% of them.')),
                            rich(i18n.t('<strong>Sharpness:</strong> among calibrated ranges, the narrower one says more.')),
                            rich(i18n.t('<strong>The Winkler score</strong> judges one range: its width, plus a penalty for every outcome outside it that grows with the distance.')),
                            rich(i18n.t('<strong>CRPS</strong> judges the whole distribution: for one fixed value it is the absolute error, so it can be compared with the MAE. Part 3 of the seminar explains it.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Calibration for one prediction: inside the range or not'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Calibration for one prediction: inside the range or not')} lede={i18n.t('The prediction of the line for a new season at {{temperature}} °C, with its ranges. Move the real value. One prediction is either inside or outside; calibration is how often, over many.', { temperature: TRY_AT })} />
                    <MetricTry metric="coverage_10_90" />
                </>
            ),
        },
        {
            title: N_('The Winkler score for one prediction'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('The Winkler score for one prediction')} lede={i18n.t('The width of the range, plus a penalty when the real value is outside it. Make the ranges wider and narrower: neither is free.')} />
                    <MetricTry metric="winkler_score_25_75_log1p" />
                </>
            ),
        },
        {
            title: N_('CRPS for one prediction'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('CRPS for one prediction')} lede={i18n.t('CRPS uses the whole distribution, not one range. It is lowest when the real value is near the line, and a narrow range only helps when it is.')} />
                    <MetricTry metric="crps_log1p" />
                </>
            ),
        },
        {
            title: N_('Validating: the scores on unseen seasons'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating: the scores on unseen seasons')} />
                    <UncertaintyScores />
                </>
            ),
        },

        // Part 4: Poisson regression ---------------------------------------------------------------------------------
        section(4, N_('What changes when the outcome is a number of cases?')),
        {
            title: N_('Case counts: the spread grows with the level'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Case counts: the spread grows with the level')} lede={i18n.t('Now the cases themselves, not the incidence: the cases of the whole country in each month of the year, over the years.')} />
                    <MonthlySpread />
                </>
            ),
        },
        {
            title: N_('Count distributions tie the spread to the mean'),
            part: 4,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Count distributions tie the spread to the mean')} lede={i18n.t('Linear regression assumes the same variance everywhere. Count data breaks that assumption.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Poisson:</strong> the variance equals the mean. More cases, more spread, but seldom enough spread for disease data.')),
                            rich(i18n.t('<strong>Negative binomial:</strong> a Poisson with extra spread. The variance is higher than the mean, by an amount the model estimates.')),
                            rich(i18n.t('In Chap, the <strong>CHAP-EWARS</strong> modeling package uses the negative binomial. The <strong>MSTL</strong> modeling packages do it another way: they forecast the logarithm of the cases.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Training and predicting with Poisson regression'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Training and predicting with Poisson regression')} lede={i18n.t('The outcome is now a count: the cases of the whole country in the peak month. Training finds the curve that makes the observed counts most probable under the Poisson distribution.')} />
                    <PoissonFit />
                </>
            ),
        },
        {
            title: N_('An example with five zones: more cases, more spread'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('An example with five zones: more cases, more spread')} lede={i18n.t('The districts grouped into five zones, so that the same model meets small and large numbers of cases.')} />
                    <ZoneCases />
                </>
            ),
        },
        {
            title: N_('Poisson regression on the zones: larger errors where more cases are expected'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Poisson regression on the zones: larger errors where more cases are expected')} />
                    <ZoneErrors />
                </>
            ),
        },
        {
            title: N_('Validating the ranges zone by zone'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating the ranges zone by zone')} lede={i18n.t('How many unseen seasons fall inside the range said to hold 80% of them, for three ways to set the width.')} />
                    <ZoneRanges />
                </>
            ),
        },
        {
            title: N_('What this means when we judge a model'),
            part: 4,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('What this means when we judge a model')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('We expect a model to miss by <strong>more cases when the number is high</strong>.')),
                            i18n.t('The same miss means different things: 100 cases off is small when 1,200 were expected, and large when 100 were.'),
                            rich(i18n.t('The uncertainty must <strong>grow with the expected number of cases</strong>, which depends on the covariates. There are many ways to estimate it, and they need to be judged too.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Validating: on the cases, or on their logarithm?'),
            part: 4,
            content: () => (
                <>
                    <Heading title={i18n.t('Validating: on the cases, or on their logarithm?')} lede={i18n.t('Both models cross-validated on the same seasons. A miss on the logarithm is a miss in percent: 100 cases off counts the same at 200 as 1,000 off at 2,000.')} />
                    <PoissonScores />
                </>
            ),
        },
        {
            title: N_('How forecasts of counts are judged'),
            part: 4,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('How forecasts of counts are judged')} lede={i18n.t('The same ideas as for linear regression, with other tools.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>On periods not used in training</strong>, and later than the training data: backtesting.')),
                            rich(i18n.t('<strong>With the whole forecast</strong>, not one number: metrics such as CRPS reward a forecast that is close and honest about its uncertainty.')),
                            rich(i18n.t('<strong>Calibration is checked on its own:</strong> does the 80% band hold about 80% of what was reported?')),
                            rich(i18n.t('<strong>On a scale where places can be compared:</strong> on the logarithm of the cases, or against a baseline model, so that the largest places do not decide the result alone.')),
                        ]}
                    />
                    <Note>{i18n.t('Part 3 of the seminar is about evaluating forecasts, and Part 4 about baseline models.')}</Note>
                </>
            ),
        },

        // Part 5: several covariates ---------------------------------------------------------------------------------
        section(5, N_('Which covariates should the model use, and how many can it carry?')),
        {
            title: N_('More covariates: a closer fit and worse predictions'),
            part: 5,
            content: () => (
                <>
                    <Heading title={i18n.t('More covariates: a closer fit and worse predictions')} lede={i18n.t('The same {{seasons}} seasons, with January temperature alone and with all eight weather covariates. A model with many parameters can follow chance patterns in the training data: overfitting.', { seasons: SEASON_COUNT })} />
                    <ScoreBars
                        models={[
                            { name: i18n.t('1 covariate'), scores: ONE },
                            { name: i18n.t('8 covariates'), scores: EIGHT },
                        ]}
                    >
                        <Metric value={i18n.t('{{training}} and {{unseen}}', { training: signed(EIGHT.r2), unseen: signed(EIGHT.cv) })} label={i18n.t('R squared with 8 covariates: on the training data, and on seasons not used in training')} />
                    </ScoreBars>
                </>
            ),
        },
        {
            title: N_('Model selection: which covariate should the line use?'),
            part: 5,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Model selection: which covariate should the line use?')} lede={i18n.t('So far the line used the mean temperature in January. That was one choice among several.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Eight candidate models.</strong> A straight line on rainfall or on temperature, summed up over the 1, 3, 6 or 12 months up to January.')),
                            rich(i18n.t('<strong>Equally flexible.</strong> Every candidate is a line with one covariate, so the R squared on the training data compares them fairly. None gains from being able to bend more.')),
                            rich(i18n.t('<strong>The rule:</strong> choose the line with the highest R squared on the training data.')),
                            rich(i18n.t('<strong>The check:</strong> the best of eight has also had some luck. Cross-validation tests the whole procedure: in each round the choice is made again without the season left out.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Eight simple models to choose from'),
            part: 5,
            content: () => (
                <>
                    <Heading title={i18n.t('Eight simple models to choose from')} lede={i18n.t('Every candidate is a straight line with one covariate, fitted to all the seasons. The one with the highest R squared on the training data is framed.')} />
                    <CandidateLines />
                </>
            ),
        },
        {
            title: N_('Cross-validation checks the choice, round by round'),
            part: 5,
            steps: SELECTION_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Cross-validation checks the choice, round by round')} />
                    <SelectionRounds step={step} />
                </>
            ),
        },
        {
            title: N_('Many models tried: the score of the best one'),
            part: 5,
            content: () => (
                <>
                    <Heading title={i18n.t('Many models tried: the score of the best one')} lede={i18n.t('Every way to use some of the eight covariates: {{models}} models, each cross-validated on the {{seasons}} seasons.', { models: CLIMATE_SELECTION.count, seasons: SEASON_COUNT })} />
                    <ManyModels />
                </>
            ),
        },
        {
            title: N_('Regularization: holding the coefficients back'),
            part: 5,
            content: () => (
                <>
                    <Heading title={i18n.t('Regularization: holding the coefficients back')} lede={i18n.t('Ridge regression is trained on the squared errors plus a penalty for large coefficients. It can carry all eight covariates, and even their squares and products: {{covariates}} covariates for {{seasons}} seasons.', { covariates: WITH_SQUARES_AND_PRODUCTS, seasons: SEASON_COUNT })} />
                    <ScoreBars
                        models={[
                            { name: i18n.t('1 covariate'), scores: ONE },
                            { name: i18n.t('8 covariates'), scores: EIGHT },
                            ...[{ name: i18n.t('8, ridge'), scores: EIGHT_RIDGE, adjusted: false as const }, { name: i18n.t('{{covariates}}, ridge', { covariates: WITH_SQUARES_AND_PRODUCTS }), scores: FLEXIBLE_RIDGE, adjusted: false as const }],
                        ]}
                    >
                            <Metric value={i18n.t('{{eight}} and {{flexible}}', { eight: signed(EIGHT_RIDGE.cv), flexible: signed(FLEXIBLE_RIDGE.cv) })} label={i18n.t('on seasons not used in training, with ridge regression: 8 and {{covariates}} covariates', { covariates: WITH_SQUARES_AND_PRODUCTS })}>
                                <p>{i18n.t('Ridge holds the coefficients back. With more covariates than seasons, plain linear regression has no single answer, and ridge still gives one. Neither beats the single covariate ({{single}}).', { single: signed(ONE.cv) })}</p>
                            </Metric>
                    </ScoreBars>
                </>
            ),
        },
        {
            title: N_('Quick check: a model that fits closely'),
            part: 5,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('Is the closer fit a better model?')} />
                    <Quiz
                        question={i18n.t('A model with 8 covariates has an R squared of {{eight}} on its training data. A model with one covariate has {{one}}. Which one predicts next season better?', { eight: signed(EIGHT.r2), one: signed(ONE.r2) })}
                        options={[
                            { label: i18n.t('The one with 8 covariates: it explains more'), explanation: i18n.t('It explains more of the data it was trained on. That says little about new data.') },
                            { label: i18n.t('You cannot tell from these numbers'), correct: true, explanation: i18n.t('Yes. Only predictions on data not used in training can tell. In this session the large model did far worse there: {{eight}} against {{one}}.', { eight: signed(EIGHT.cv), one: signed(ONE.cv) }) },
                            { label: i18n.t('The one with one covariate: simple models are always better'), explanation: i18n.t('Not always. A flexible model can be better when there is enough data. Validation on unseen data decides.') },
                        ]}
                    />
                </>
            ),
        },

        // Part 6: machine learning -----------------------------------------------------------------------------------
        section(6, N_('Can the model find the covariates and the shapes by itself?')),
        {
            title: N_('Machine learning: the model finds covariates and shapes itself'),
            part: 6,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Machine learning: the model finds covariates and shapes itself')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('So far we chose the covariates and the shape, and the training found the coefficients.'),
                            rich(i18n.t('A <strong>regression tree</strong> asks yes-or-no questions about the covariates. Which covariate it asks about is <strong>covariate selection</strong>; where it splits gives <strong>non-linearities</strong>; a question that follows another gives <strong>interactions</strong>.')),
                            rich(i18n.t('A <strong>random forest</strong> is the mean of many trees, each trained on a random draw of the data.')),
                            rich(i18n.t('Training, predicting and validating are <strong>the same three steps</strong>. More flexibility needs more data.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('A regression tree on the 17 seasons'),
            part: 6,
            content: () => (
                <>
                    <Heading title={i18n.t('A regression tree on the 17 seasons')} lede={i18n.t('Trained on all eight covariates, with at most two questions in a row and at least three seasons in each box.')} />
                    <TreeDiagram />
                </>
            ),
        },
        {
            title: N_('A random forest: many trees averaged'),
            part: 6,
            content: () => (
                <>
                    <Heading title={i18n.t('A random forest: many trees averaged')} />
                    <ForestView />
                </>
            ),
        },

        // Part 7: nested cross-validation ----------------------------------------------------------------------------
        section(7, N_('We chose between models many times. Are the chosen ones as good as their scores say?')),
        {
            title: N_('Testing: the best of many models looks better than it is'),
            part: 7,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Testing: the best of many models looks better than it is')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('We seldom try one model. With eight covariates there are <strong>{{models}} ways</strong> to pick some of them.', { models: CLIMATE_SELECTION.count })),
                            rich(i18n.t("Each model's validation score is partly skill and <strong>partly luck</strong> with these seasons.")),
                            rich(i18n.t('The model with the best score is likely to have had <strong>good luck</strong>, so its score is too optimistic.')),
                            rich(i18n.t('The answer is <strong>test data</strong>: data that is used neither to train the models nor to choose between them.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Nested cross-validation: the choice is tested too'),
            part: 7,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Nested cross-validation: the choice is tested too')} lede={i18n.t('A test set kept aside costs seasons we cannot spare. Nested cross-validation lets every season be test data once.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Leave one season out</strong> as test data.')),
                            rich(i18n.t('<strong>Choose the model without it:</strong> cross-validate all {{models}} models on the other {{seasons}} seasons and take the best.', { models: CLIMATE_SELECTION.count, seasons: SEASON_COUNT - 1 })),
                            rich(i18n.t('<strong>Test the chosen model</strong> on the season left out.')),
                            rich(i18n.t('<strong>Repeat for every season.</strong> The errors together give a score that had no part in any choice.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Nested cross-validation round by round'),
            part: 7,
            steps: NESTED_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Nested cross-validation round by round')} />
                    <NestedRounds step={step} />
                </>
            ),
        },
        {
            title: N_('Nested cross-validation for every kind of choice'),
            part: 7,
            steps: KIND_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Nested cross-validation for every kind of choice')} lede={i18n.t('Each choice made in this session, tested the same way: the choice is made again in every round, without the season left out.')} />
                    <NestedKinds step={step} />
                </>
            ),
        },
        {
            title: N_('Quick check: which number to trust'),
            part: 7,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('Which number says how good the model is?')} />
                    <Quiz
                        question={i18n.t("A team tries 40 models and reports the cross-validated R squared of the best one, 0.35. What can you expect when that model is used on next year's data?")}
                        options={[
                            { label: i18n.t('About 0.35: cross-validation uses data the model has not seen'), explanation: i18n.t('Each model was scored on unseen data, but the best one was picked by that score. Picking uses the data once more.') },
                            { label: i18n.t('Probably somewhat lower than 0.35'), correct: true, explanation: i18n.t('Yes. The best of 40 is partly the luckiest of 40. Test data that had no part in the choice, or nested cross-validation, gives the honest number.') },
                            { label: i18n.t('Higher than 0.35, since the model gets more data'), explanation: i18n.t('More data can help a little, but the score was chosen as the highest of 40, which pulls the other way.') },
                        ]}
                    />
                </>
            ),
        },

        // Closing ----------------------------------------------------------------------------------------------------
        {
            title: N_('The same ideas for the models in Chap'),
            part: 7,
            steps: SUMMARY_ROWS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('The same ideas for the models in Chap')} />
                    <table className="stat-table">
                        <thead>
                            <tr><th>{i18n.t('Idea')}</th><th>{i18n.t('In linear regression')}</th><th>{i18n.t('For the models in Chap')}</th></tr>
                        </thead>
                        <tbody>
                            {SUMMARY_ROWS.map(([idea, regression, inChap], index) => (
                                <tr key={idea} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>
                                    <td><strong>{i18n.t(idea)}</strong></td><td>{i18n.t(regression)}</td><td>{i18n.t(inChap)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: N_('Where the data comes from'),
            part: 7,
            content: () => (
                <>
                    <Heading title={i18n.t('Where the data comes from')} lede={i18n.t('All plots show Malawi as a whole: the mean or the sum over {{districts}} districts (Likoma has no case data), worked out from the open dataset at github.com/dhis2/climate-health-data (folder mwi).', { districts: DISTRICTS.length })} />
                    <Points
                        step={4}
                        items={[
                            rich(i18n.t("<strong>Malaria cases:</strong> Elling et al. (2025), Malawi Malaria Incidence 2005–2023, doi.org/10.5281/zenodo.17161438, CC BY 4.0. The values are the authors' processed case counts, with their adjustment for underreporting in 2013 and 2014.")),
                            rich(i18n.t('<strong>Rainfall:</strong> CHIRPS v3, UCSB Climate Hazards Center, doi.org/10.15780/G2JQ0P, CC BY 4.0; Funk et al. (2026), doi.org/10.1038/s41597-026-07096-4.')),
                            rich(i18n.t('<strong>Temperature:</strong> ERA5-Land, Copernicus Climate Change Service / ECMWF, monthly aggregation by Google Earth Engine; Muñoz Sabater (2019), doi.org/10.24381/cds.68d2bb30, Licence to Use Copernicus Products. Contains modified Copernicus Climate Change Service information (2005–2023). The European Commission and ECMWF are not responsible for uses of the Copernicus data.')),
                            rich(i18n.t('<strong>Population and district boundaries:</strong> WorldPop, University of Southampton, CC BY 4.0; the product changes in 2021. National Statistics Office of Malawi and OCHA ROSEA, through geoBoundaries, CC BY 3.0 IGO.')),
                            i18n.t('The slides show simple regressions made for teaching. They are not results about malaria in Malawi. The {{season}} season is left out, and the months from {{from}} to {{to}} in the plot of monthly cases: the curve has no seasonal peak there, in the period the authors adjusted for underreporting.', { season: SEASON_LEFT_OUT, from: FLAT_PERIOD.from, to: FLAT_PERIOD.to }),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 7,
            content: () => (
                <>
                    <Heading title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            i18n.t('Every model is trained, predicts, and is validated on data it has not seen. On the data it was trained on, a model with 8 covariates reached an R squared of {{training}}. On unseen seasons it reached {{unseen}}.', { training: signed(EIGHT.r2), unseen: signed(EIGHT.cv) }),
                            i18n.t('A prediction with uncertainty is judged as a whole, with scores such as CRPS and the Winkler score. Case counts need a model whose spread grows with the level, and more spread than Poisson gives.'),
                            i18n.t('The best of many models looks better than it is: {{best}} for the best of {{models}} here, and {{nested}} when the choice was tested too. Nested cross-validation tests the choice together with the model.', { best: signed(CLIMATE_SELECTION.best.cv), models: CLIMATE_SELECTION.count, nested: signed(NESTED_R2) }),
                        ]}
                    />
                    <Callout><p>{i18n.t('Next: Part 1, what a model is in Chap and how to read a probabilistic forecast.')}</p></Callout>
                </>
            ),
        },
    ],
};
