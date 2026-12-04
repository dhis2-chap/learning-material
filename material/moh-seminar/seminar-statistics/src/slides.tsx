import { Callout, Goals, Heading, Note, Points, Quiz, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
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

const TITLE = 'From linear regression to the models in Chap';
const LABEL = 'Preparation';
const SUMMARY = 'Training, predicting and validating, for one kind of model after another: from a straight line to machine learning, and how the choices between them are tested.';
const PARTS = ['Plan and example', 'A straight line', 'A curve', 'Uncertainty', 'Counts', 'Several covariates', 'Machine learning', 'Nested cross-validation'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

const PLAN = [
    <><strong>Simple linear regression:</strong> one covariate, a straight line.</>,
    <><strong>Non-linear regression:</strong> a curve instead of a line.</>,
    <><strong>With uncertainty:</strong> a range of possible values instead of one.</>,
    <><strong>Poisson regression:</strong> a model made for counts.</>,
    <><strong>Several covariates:</strong> choosing between them, and regularization.</>,
    <><strong>Machine learning:</strong> the model finds covariates and shapes itself.</>,
    <><strong>Nested cross-validation:</strong> testing the choices we made along the way.</>,
];

const ASSUMPTIONS = [
    <>The relation is a <strong>straight line</strong>.</>,
    <>The errors around the line follow a <strong>normal distribution</strong>.</>,
    <>The <strong>spread</strong> of the errors is the same everywhere.</>,
    <>The errors are <strong>independent</strong> of each other.</>,
];

const SUMMARY_ROWS = [
    ['Training', 'Find the line with the smallest squared errors', 'A model is trained on the history of cases and climate. Part 1 shows how'],
    ['Predicting', 'Read the value off the line', 'A forecast: many possible values for each period ahead'],
    ['Validating', 'R squared on seasons not used in training', 'Backtesting: forecast from earlier points in the history and compare with what was reported'],
    ['Uncertainty', 'Samples around the line, judged by CRPS and the Winkler score', 'The possible values of the forecast give the range. CRPS judges it'],
    ['Count data', 'Poisson regression: the right shape, far too little spread', 'CHAP-EWARS uses the negative binomial. The MSTL modeling packages forecast the logarithm of the cases'],
    ['Several covariates and machine learning', 'Model selection, ridge, a tree and a random forest', 'Some modeling packages use machine learning, such as a random forest'],
    ['Testing', 'Nested cross-validation: the choice of model is tested too', 'The same care when many models are evaluated. Part 4 comes back to it'],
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
            content: () => <TitleSlide eyebrow={`Seminar on models and evaluation · ${LABEL}`} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'What you will be able to do after the seminar',
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="The whole seminar" title="By the end of the seminar you can…" />
                    <Goals
                        step={step}
                        items={[
                            <>Judge the <strong>evaluations of several models</strong> and decide which of them, if any, to use for prediction.</>,
                            <>Say <strong>how good</strong> the model can be expected to be at a given task.</>,
                            <>Make sure it works <strong>as well in practice</strong> as it did in the evaluation.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 0: the plan and the example ---------------------------------------------------------------------------
        section(0, 'What does the seminar ask of you, and where does this session start?'),
        {
            title: 'What the seminar will ask of you',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="What the seminar will ask of you" lede="Some of the ideas are advanced." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Probabilistic metrics</strong>, such as CRPS and log-CRPS.</>,
                            <><strong>Multiple comparisons</strong>, or multiple testing: what happens when many models are tried.</>,
                            <>Reading <strong>evaluation plots</strong>.</>,
                            <>Models for data that is spread over <strong>both places and time</strong>.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'This session starts with simpler problems',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="This session starts with simpler problems" />
                    <Points
                        step={step}
                        items={[
                            <>The models in Chap forecast case counts for several periods ahead, as a range of values. In statistical terms: <strong>probabilistic, multi-horizon time series models for count data</strong>.</>,
                            <>Regression and classification are <strong>simpler problems</strong> that you know.</>,
                            <>We use them to show what is <strong>the same</strong> for the models in Chap, and what is <strong>different</strong>.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'The plan: train, predict, validate, for one model after another',
            part: 0,
            steps: 6,
            content: ({ step }) => (
                <>
                    <Heading title="The plan: train, predict, validate, for one model after another" lede="Three steps come back in every part. Together they are the backbone for the concepts used in Chap." />
                    <Points
                        step={step}
                        items={PLAN}
                    />
                </>
            ),
        },
        {
            title: 'The example: the peak of each malaria season',
            part: 0,
            content: () => (
                <>
                    <Heading title="The example: the peak of each malaria season" lede={`For each district of Malawi and each season we take the incidence in the peak month. The mean over the ${DISTRICTS.length} districts gives one number for the country and the season.`} />
                    <SeasonPeaks />
                    <Note>The regressions in this session are simple ones, made for teaching. They are not results about malaria in Malawi.</Note>
                </>
            ),
        },
        {
            title: 'The covariates: weather before the peak',
            part: 0,
            content: () => (
                <>
                    <Heading title="The covariates: weather before the peak" lede={`Climate data can be summed up over a month or over a year. Each season gets rainfall and temperature over 1, 3, 6 and 12 months. The ${SEASON_LEFT_OUT} season is left out, because its reported curve has no peak.`} />
                    <CountryLine show="points" />
                </>
            ),
        },

        // Part 1: simple linear regression ---------------------------------------------------------------------------
        section(1, 'What does a model do when it is trained, when it predicts, and when it is validated?'),
        {
            title: 'Training: finding the best line',
            part: 1,
            content: () => (
                <>
                    <Heading title="Training: finding the best line" lede="With one covariate the line is easy to see. With two it is a flat surface over the two. With more it works the same way, though nobody can draw it." />
                    <CountryLine show="line" />
                </>
            ),
        },
        {
            title: 'The best line has the smallest squared errors',
            part: 1,
            content: () => (
                <>
                    <Heading title="The best line has the smallest squared errors" lede="The error of a season is how far its point lies from the line. Training squares the errors and makes their sum as small as it can, so large errors count more." />
                    <CountryLine show="errors" />
                </>
            ),
        },
        {
            title: 'Predicting: reading a value off the line',
            part: 1,
            content: () => (
                <>
                    <Heading title="Predicting: reading a value off the line" lede="A new season comes with its own covariates. The prediction is the place on the fitted line for those values." />
                    <CountryLine show="predict" />
                </>
            ),
        },
        {
            title: 'Validating with RMSE: large errors count more',
            part: 1,
            content: () => (
                <>
                    <Heading title="Validating with RMSE: large errors count more" lede={`Are the predictions close to the real values? For the line through the ${SEASON_MEANS.length} seasons, measured on the training data for now. The mean peak is ${one(COUNTRY_MEAN_PEAK)} cases per 1,000.`} />
                    <ErrorBars measure="rmse" />
                </>
            ),
        },
        {
            title: 'Validating with MAE: every error counts by its size',
            part: 1,
            content: () => (
                <>
                    <Heading title="Validating with MAE: every error counts by its size" lede="The same errors, without squaring them." />
                    <ErrorBars measure="mae" />
                </>
            ),
        },
        {
            title: 'The same errors, counted two ways',
            part: 1,
            content: () => (
                <>
                    <Heading title="The same errors, counted two ways" lede="Each season is coloured by its share of the whole error. Squaring moves the weight to the few seasons far from the line." />
                    <ErrorShares />
                </>
            ),
        },
        {
            title: 'MAE and RMSE when the largest error changes',
            part: 1,
            content: () => (
                <>
                    <Heading title="MAE and RMSE when the largest error changes" lede="The errors of the line for the seasons. Make the largest one smaller or larger: MAE follows a little, RMSE much more." />
                    <ErrorsTry />
                </>
            ),
        },
        {
            title: 'Validating with R squared: how much better than guessing the mean',
            part: 1,
            content: () => (
                <>
                    <Heading title="Validating with R squared: how much better than guessing the mean" />
                    <RSquaredPlots />
                </>
            ),
        },
        {
            title: 'Three ways to work out R squared',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Three ways to work out R squared" />
                    <Points
                        step={step}
                        items={[
                            <><strong>On the training data.</strong> How well the model fits the rows it was trained on. This is biased: the model has already seen the answers.</>,
                            <><strong>Adjusted R squared.</strong> A correction for the number of covariates. It takes knowing exactly how the model works, so it exists for linear regression and few other models.</>,
                            <><strong>On data not used in training</strong> (cross-validation). Leave one season out, train on the rest, predict the season left out, and repeat for every season. This is the one that matters most for us.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Why squared errors: what linear regression assumes',
            part: 1,
            steps: ASSUMPTIONS.length,
            content: ({ step }) => (
                <>
                    <Heading title="Why squared errors: what linear regression assumes" />
                    <Points step={step} items={ASSUMPTIONS} />
                    {step >= ASSUMPTIONS.length && (
                        <Callout><p>If these hold, the line with the smallest squared errors is also the line that makes the observed data most probable: the maximum likelihood fit. That is why training uses squared errors, and why the RMSE is the natural measure for this model.</p></Callout>
                    )}
                </>
            ),
        },

        // Part 2: non-linear regression ------------------------------------------------------------------------------
        section(2, 'What if the relation is not a straight line?'),
        {
            title: 'Training: a curve instead of a line',
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Training: a curve instead of a line" />
                    <Points
                        step={step}
                        items={[
                            <>The strong assumptions belong to linear regression, not to regression as such. A covariate can act along a <strong>curve</strong>.</>,
                            <>A linear regression can hold a curve with <strong>new covariates</strong>: the square of the temperature, its cube, and higher powers.</>,
                            <><strong>Training is the same:</strong> the curve with the smallest squared errors. The degree says how much it may bend.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Predicting: reading a value off the curve',
            part: 2,
            content: () => (
                <>
                    <Heading title="Predicting: reading a value off the curve" lede="A curve of degree 4 on the same seasons: the temperature and its powers up to the fourth as covariates." />
                    <CurvePredict />
                </>
            ),
        },
        {
            title: 'Validating: a more flexible curve is better on the training data, worse on new seasons',
            part: 2,
            steps: CURVES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Validating: a more flexible curve is better on the training data, worse on new seasons" lede={`The same ${SEASON_MEANS.length} seasons. A curve of higher degree adds the square, the cube and higher powers of the temperature as covariates, so it can bend more.`} />
                    <CurveFits step={step} />
                </>
            ),
        },
        {
            title: 'Cross-validation round by round, for the curve of degree 6',
            part: 2,
            steps: ROUND_SEASONS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Cross-validation round by round, for the curve of degree 6" lede="In each round one season is left out, the curve is fitted to the others, and it predicts the season it has not seen. The errors of all the rounds together give the R squared on unseen seasons." />
                    <CvRounds step={step} />
                </>
            ),
        },

        // Part 3: uncertainty ----------------------------------------------------------------------------------------
        section(3, 'How sure is the model, and how do we judge whether it is right about that?'),
        {
            title: 'Linear regression gives a range around the line',
            part: 3,
            content: () => (
                <>
                    <Heading title="Linear regression gives a range around the line" lede="Normal errors with the same spread everywhere are built into the model, so an estimate of the uncertainty comes with it: a range for any share of the outcomes we ask for." />
                    <CountryLine show="range" />
                </>
            ),
        },
        {
            title: 'Two simple ways to sample from the predictive distribution',
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Two simple ways to sample from the predictive distribution" />
                    <Points
                        step={step}
                        items={[
                            <>A prediction with uncertainty is a <strong>distribution</strong>: all the values the outcome may take, and how likely each is. In practice it is often given as <strong>samples</strong>.</>,
                            <><strong>Way 1, normal errors:</strong> the value on the line plus a draw from a normal distribution with the spread of the training errors.</>,
                            <><strong>Way 2, the errors themselves:</strong> the value on the line plus one of the training errors, drawn at random.</>,
                            <>Both are simple. Neither counts the uncertainty in the line itself, so with few seasons the ranges are a little too narrow.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Training: the line and the spread of its errors',
            part: 3,
            content: () => (
                <>
                    <Heading title="Training: the line and the spread of its errors" />
                    <ErrorSpread />
                </>
            ),
        },
        {
            title: 'Predicting: many possible values instead of one',
            part: 3,
            content: () => (
                <>
                    <Heading title="Predicting: many possible values instead of one" />
                    <SamplePredict />
                </>
            ),
        },
        {
            title: 'Validating: what makes a range good',
            part: 3,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Validating: what makes a range good" lede="RMSE and R squared judge only the middle of the prediction. For both scores below, lower is better." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Calibration:</strong> a range said to hold 80% of the outcomes holds about 80% of them.</>,
                            <><strong>Sharpness:</strong> among calibrated ranges, the narrower one says more.</>,
                            <><strong>The Winkler score</strong> judges one range: its width, plus a penalty for every outcome outside it that grows with the distance.</>,
                            <><strong>CRPS</strong> judges the whole distribution: for one fixed value it is the absolute error, so it can be compared with the MAE. Part 3 of the seminar explains it.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Calibration for one prediction: inside the range or not',
            part: 3,
            content: () => (
                <>
                    <Heading title="Calibration for one prediction: inside the range or not" lede={`The prediction of the line for a new season at ${TRY_AT} °C, with its ranges. Move the real value. One prediction is either inside or outside; calibration is how often, over many.`} />
                    <MetricTry metric="coverage_10_90" />
                </>
            ),
        },
        {
            title: 'The Winkler score for one prediction',
            part: 3,
            content: () => (
                <>
                    <Heading title="The Winkler score for one prediction" lede="The width of the range, plus a penalty when the real value is outside it. Make the ranges wider and narrower: neither is free." />
                    <MetricTry metric="winkler_score_25_75_log1p" />
                </>
            ),
        },
        {
            title: 'CRPS for one prediction',
            part: 3,
            content: () => (
                <>
                    <Heading title="CRPS for one prediction" lede="CRPS uses the whole distribution, not one range. It is lowest when the real value is near the line, and a narrow range only helps when it is." />
                    <MetricTry metric="crps_log1p" />
                </>
            ),
        },
        {
            title: 'Validating: the scores on unseen seasons',
            part: 3,
            content: () => (
                <>
                    <Heading title="Validating: the scores on unseen seasons" />
                    <UncertaintyScores />
                </>
            ),
        },

        // Part 4: Poisson regression ---------------------------------------------------------------------------------
        section(4, 'What changes when the outcome is a number of cases?'),
        {
            title: 'Case counts: the spread grows with the level',
            part: 4,
            content: () => (
                <>
                    <Heading title="Case counts: the spread grows with the level" lede="Now the cases themselves, not the incidence: the cases of the whole country in each month of the year, over the years." />
                    <MonthlySpread />
                </>
            ),
        },
        {
            title: 'Count distributions tie the spread to the mean',
            part: 4,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Count distributions tie the spread to the mean" lede="Linear regression assumes the same variance everywhere. Count data breaks that assumption." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Poisson:</strong> the variance equals the mean. More cases, more spread, but seldom enough spread for disease data.</>,
                            <><strong>Negative binomial:</strong> a Poisson with extra spread. The variance is higher than the mean, by an amount the model estimates.</>,
                            <>In Chap, the <strong>CHAP-EWARS</strong> modeling package uses the negative binomial. The <strong>MSTL</strong> modeling packages do it another way: they forecast the logarithm of the cases.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Training and predicting with Poisson regression',
            part: 4,
            content: () => (
                <>
                    <Heading title="Training and predicting with Poisson regression" lede="The outcome is now a count: the cases of the whole country in the peak month. Training finds the curve that makes the observed counts most probable under the Poisson distribution." />
                    <PoissonFit />
                </>
            ),
        },
        {
            title: 'An example with five zones: more cases, more spread',
            part: 4,
            content: () => (
                <>
                    <Heading title="An example with five zones: more cases, more spread" lede="The districts grouped into five zones, so that the same model meets small and large numbers of cases." />
                    <ZoneCases />
                </>
            ),
        },
        {
            title: 'Poisson regression on the zones: larger errors where more cases are expected',
            part: 4,
            content: () => (
                <>
                    <Heading title="Poisson regression on the zones: larger errors where more cases are expected" />
                    <ZoneErrors />
                </>
            ),
        },
        {
            title: 'Validating the ranges zone by zone',
            part: 4,
            content: () => (
                <>
                    <Heading title="Validating the ranges zone by zone" lede="How many unseen seasons fall inside the range said to hold 80% of them, for three ways to set the width." />
                    <ZoneRanges />
                </>
            ),
        },
        {
            title: 'What this means when we judge a model',
            part: 4,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="What this means when we judge a model" />
                    <Points
                        step={step}
                        items={[
                            <>We expect a model to miss by <strong>more cases when the number is high</strong>.</>,
                            <>The same miss means different things: 100 cases off is small when 1,200 were expected, and large when 100 were.</>,
                            <>The uncertainty must <strong>grow with the expected number of cases</strong>, which depends on the covariates. There are many ways to estimate it, and they need to be judged too.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Validating: on the cases, or on their logarithm?',
            part: 4,
            content: () => (
                <>
                    <Heading title="Validating: on the cases, or on their logarithm?" lede="Both models cross-validated on the same seasons. A miss on the logarithm is a miss in percent: 100 cases off counts the same at 200 as 1,000 off at 2,000." />
                    <PoissonScores />
                </>
            ),
        },
        {
            title: 'How forecasts of counts are judged',
            part: 4,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="How forecasts of counts are judged" lede="The same ideas as for linear regression, with other tools." />
                    <Points
                        step={step}
                        items={[
                            <><strong>On periods not used in training</strong>, and later than the training data: backtesting.</>,
                            <><strong>With the whole forecast</strong>, not one number: metrics such as CRPS reward a forecast that is close and honest about its uncertainty.</>,
                            <><strong>Calibration is checked on its own:</strong> does the 80% band hold about 80% of what was reported?</>,
                            <><strong>On a scale where places can be compared:</strong> on the logarithm of the cases, or against a baseline model, so that the largest places do not decide the result alone.</>,
                        ]}
                    />
                    <Note>Part 3 of the seminar is about evaluating forecasts, and Part 4 about baseline models.</Note>
                </>
            ),
        },

        // Part 5: several covariates ---------------------------------------------------------------------------------
        section(5, 'Which covariates should the model use, and how many can it carry?'),
        {
            title: 'More covariates: a closer fit and worse predictions',
            part: 5,
            content: () => (
                <>
                    <Heading title="More covariates: a closer fit and worse predictions" lede={`The same ${SEASON_COUNT} seasons, with January temperature alone and with all eight weather covariates. A model with many parameters can follow chance patterns in the training data: overfitting.`} />
                    <ScoreBars
                        models={[
                            { name: '1 covariate', scores: ONE },
                            { name: '8 covariates', scores: EIGHT },
                        ]}
                    >
                        <Metric value={`${signed(EIGHT.r2)} and ${signed(EIGHT.cv)}`} label="R squared with 8 covariates: on the training data, and on seasons not used in training" />
                    </ScoreBars>
                </>
            ),
        },
        {
            title: 'Model selection: which covariate should the line use?',
            part: 5,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Model selection: which covariate should the line use?" lede="So far the line used the mean temperature in January. That was one choice among several." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Eight candidate models.</strong> A straight line on rainfall or on temperature, summed up over the 1, 3, 6 or 12 months up to January.</>,
                            <><strong>Equally flexible.</strong> Every candidate is a line with one covariate, so the R squared on the training data compares them fairly. None gains from being able to bend more.</>,
                            <><strong>The rule:</strong> choose the line with the highest R squared on the training data.</>,
                            <><strong>The check:</strong> the best of eight has also had some luck. Cross-validation tests the whole procedure: in each round the choice is made again without the season left out.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Eight simple models to choose from',
            part: 5,
            content: () => (
                <>
                    <Heading title="Eight simple models to choose from" lede="Every candidate is a straight line with one covariate, fitted to all the seasons. The one with the highest R squared on the training data is framed." />
                    <CandidateLines />
                </>
            ),
        },
        {
            title: 'Cross-validation checks the choice, round by round',
            part: 5,
            steps: SELECTION_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title="Cross-validation checks the choice, round by round" />
                    <SelectionRounds step={step} />
                </>
            ),
        },
        {
            title: 'Many models tried: the score of the best one',
            part: 5,
            content: () => (
                <>
                    <Heading title="Many models tried: the score of the best one" lede={`Every way to use some of the eight covariates: ${CLIMATE_SELECTION.count} models, each cross-validated on the ${SEASON_COUNT} seasons.`} />
                    <ManyModels />
                </>
            ),
        },
        {
            title: 'Regularization: holding the coefficients back',
            part: 5,
            content: () => (
                <>
                    <Heading title="Regularization: holding the coefficients back" lede={`Ridge regression is trained on the squared errors plus a penalty for large coefficients. It can carry all eight covariates, and even their squares and products: ${WITH_SQUARES_AND_PRODUCTS} covariates for ${SEASON_COUNT} seasons.`} />
                    <ScoreBars
                        models={[
                            { name: '1 covariate', scores: ONE },
                            { name: '8 covariates', scores: EIGHT },
                            ...[{ name: '8, ridge', scores: EIGHT_RIDGE, adjusted: false as const }, { name: `${WITH_SQUARES_AND_PRODUCTS}, ridge`, scores: FLEXIBLE_RIDGE, adjusted: false as const }],
                        ]}
                    >
                            <Metric value={`${signed(EIGHT_RIDGE.cv)} and ${signed(FLEXIBLE_RIDGE.cv)}`} label={`on seasons not used in training, with ridge regression: 8 and ${WITH_SQUARES_AND_PRODUCTS} covariates`}>
                                <p>Ridge holds the coefficients back. With more covariates than seasons, plain linear regression has no single answer, and ridge still gives one. Neither beats the single covariate ({signed(ONE.cv)}).</p>
                            </Metric>
                    </ScoreBars>
                </>
            ),
        },
        {
            title: 'Quick check: a model that fits closely',
            part: 5,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Is the closer fit a better model?" />
                    <Quiz
                        question={`A model with 8 covariates has an R squared of ${signed(EIGHT.r2)} on its training data. A model with one covariate has ${signed(ONE.r2)}. Which one predicts next season better?`}
                        options={[
                            { label: 'The one with 8 covariates: it explains more', explanation: 'It explains more of the data it was trained on. That says little about new data.' },
                            { label: 'You cannot tell from these numbers', correct: true, explanation: `Yes. Only predictions on data not used in training can tell. In this session the large model did far worse there: ${signed(EIGHT.cv)} against ${signed(ONE.cv)}.` },
                            { label: 'The one with one covariate: simple models are always better', explanation: 'Not always. A flexible model can be better when there is enough data. Validation on unseen data decides.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 6: machine learning -----------------------------------------------------------------------------------
        section(6, 'Can the model find the covariates and the shapes by itself?'),
        {
            title: 'Machine learning: the model finds covariates and shapes itself',
            part: 6,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Machine learning: the model finds covariates and shapes itself" />
                    <Points
                        step={step}
                        items={[
                            <>So far we chose the covariates and the shape, and the training found the coefficients.</>,
                            <>A <strong>regression tree</strong> asks yes-or-no questions about the covariates. Which covariate it asks about is <strong>covariate selection</strong>; where it splits gives <strong>non-linearities</strong>; a question that follows another gives <strong>interactions</strong>.</>,
                            <>A <strong>random forest</strong> is the mean of many trees, each trained on a random draw of the data.</>,
                            <>Training, predicting and validating are <strong>the same three steps</strong>. More flexibility needs more data.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'A regression tree on the 17 seasons',
            part: 6,
            content: () => (
                <>
                    <Heading title="A regression tree on the 17 seasons" lede="Trained on all eight covariates, with at most two questions in a row and at least three seasons in each box." />
                    <TreeDiagram />
                </>
            ),
        },
        {
            title: 'A random forest: many trees averaged',
            part: 6,
            content: () => (
                <>
                    <Heading title="A random forest: many trees averaged" />
                    <ForestView />
                </>
            ),
        },

        // Part 7: nested cross-validation ----------------------------------------------------------------------------
        section(7, 'We chose between models many times. Are the chosen ones as good as their scores say?'),
        {
            title: 'Testing: the best of many models looks better than it is',
            part: 7,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Testing: the best of many models looks better than it is" />
                    <Points
                        step={step}
                        items={[
                            <>We seldom try one model. With eight covariates there are <strong>{CLIMATE_SELECTION.count} ways</strong> to pick some of them.</>,
                            <>Each model's validation score is partly skill and <strong>partly luck</strong> with these seasons.</>,
                            <>The model with the best score is likely to have had <strong>good luck</strong>, so its score is too optimistic.</>,
                            <>The answer is <strong>test data</strong>: data that is used neither to train the models nor to choose between them.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Nested cross-validation: the choice is tested too',
            part: 7,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Nested cross-validation: the choice is tested too" lede="A test set kept aside costs seasons we cannot spare. Nested cross-validation lets every season be test data once." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Leave one season out</strong> as test data.</>,
                            <><strong>Choose the model without it:</strong> cross-validate all {CLIMATE_SELECTION.count} models on the other {SEASON_COUNT - 1} seasons and take the best.</>,
                            <><strong>Test the chosen model</strong> on the season left out.</>,
                            <><strong>Repeat for every season.</strong> The errors together give a score that had no part in any choice.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Nested cross-validation round by round',
            part: 7,
            steps: NESTED_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title="Nested cross-validation round by round" />
                    <NestedRounds step={step} />
                </>
            ),
        },
        {
            title: 'Nested cross-validation for every kind of choice',
            part: 7,
            steps: KIND_STEPS,
            content: ({ step }) => (
                <>
                    <Heading title="Nested cross-validation for every kind of choice" lede="Each choice made in this session, tested the same way: the choice is made again in every round, without the season left out." />
                    <NestedKinds step={step} />
                </>
            ),
        },
        {
            title: 'Quick check: which number to trust',
            part: 7,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Which number says how good the model is?" />
                    <Quiz
                        question="A team tries 40 models and reports the cross-validated R squared of the best one, 0.35. What can you expect when that model is used on next year's data?"
                        options={[
                            { label: 'About 0.35: cross-validation uses data the model has not seen', explanation: 'Each model was scored on unseen data, but the best one was picked by that score. Picking uses the data once more.' },
                            { label: 'Probably somewhat lower than 0.35', correct: true, explanation: 'Yes. The best of 40 is partly the luckiest of 40. Test data that had no part in the choice, or nested cross-validation, gives the honest number.' },
                            { label: 'Higher than 0.35, since the model gets more data', explanation: 'More data can help a little, but the score was chosen as the highest of 40, which pulls the other way.' },
                        ]}
                    />
                </>
            ),
        },

        // Closing ----------------------------------------------------------------------------------------------------
        {
            title: 'The same ideas for the models in Chap',
            part: 7,
            steps: SUMMARY_ROWS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="The same ideas for the models in Chap" />
                    <table className="stat-table">
                        <thead>
                            <tr><th>Idea</th><th>In linear regression</th><th>For the models in Chap</th></tr>
                        </thead>
                        <tbody>
                            {SUMMARY_ROWS.map(([idea, regression, inChap], index) => (
                                <tr key={idea} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>
                                    <td><strong>{idea}</strong></td><td>{regression}</td><td>{inChap}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: 'Where the data comes from',
            part: 7,
            content: () => (
                <>
                    <Heading title="Where the data comes from" lede={`All plots show Malawi as a whole: the mean or the sum over ${DISTRICTS.length} districts (Likoma has no case data), worked out from the open dataset at github.com/dhis2/climate-health-data (folder mwi).`} />
                    <Points
                        step={4}
                        items={[
                            <><strong>Malaria cases:</strong> Elling et al. (2025), Malawi Malaria Incidence 2005–2023, doi.org/10.5281/zenodo.17161438, CC BY 4.0. The values are the authors' processed case counts, with their adjustment for underreporting in 2013 and 2014.</>,
                            <><strong>Rainfall:</strong> CHIRPS v3, UCSB Climate Hazards Center, doi.org/10.15780/G2JQ0P, CC BY 4.0; Funk et al. (2026), doi.org/10.1038/s41597-026-07096-4.</>,
                            <><strong>Temperature:</strong> ERA5-Land, Copernicus Climate Change Service / ECMWF, monthly aggregation by Google Earth Engine; Muñoz Sabater (2019), doi.org/10.24381/cds.68d2bb30, Licence to Use Copernicus Products. Contains modified Copernicus Climate Change Service information (2005–2023). The European Commission and ECMWF are not responsible for uses of the Copernicus data.</>,
                            <><strong>Population and district boundaries:</strong> WorldPop, University of Southampton, CC BY 4.0; the product changes in 2021. National Statistics Office of Malawi and OCHA ROSEA, through geoBoundaries, CC BY 3.0 IGO.</>,
                            <>The slides show simple regressions made for teaching. They are not results about malaria in Malawi. The {SEASON_LEFT_OUT} season is left out, and the months from {FLAT_PERIOD.from} to {FLAT_PERIOD.to} in the plot of monthly cases: the curve has no seasonal peak there, in the period the authors adjusted for underreporting.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Take home',
            part: 7,
            content: () => (
                <>
                    <Heading title="Take home" />
                    <Takeaways
                        items={[
                            <>Every model is trained, predicts, and is validated on data it has not seen. On the data it was trained on, a model with 8 covariates reached an R squared of {signed(EIGHT.r2)}. On unseen seasons it reached {signed(EIGHT.cv)}.</>,
                            <>A prediction with uncertainty is judged as a whole, with scores such as CRPS and the Winkler score. Case counts need a model whose spread grows with the level, and more spread than Poisson gives.</>,
                            <>The best of many models looks better than it is: {signed(CLIMATE_SELECTION.best.cv)} for the best of {CLIMATE_SELECTION.count} here, and {signed(NESTED_R2)} when the choice was tested too. Nested cross-validation tests the choice together with the model.</>,
                        ]}
                    />
                    <Callout><p>Next: Part 1, what a model is in Chap and how to read a probabilistic forecast.</p></Callout>
                </>
            ),
        },
    ],
};
