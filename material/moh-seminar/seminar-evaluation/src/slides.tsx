import { Callout, Goals, Heading, i18n, N_, Note, Points, Quiz, rich, SectionSlide, Takeaways, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as metricsTogether } from '@learning-material/metrics-together/slides';
import { modelCapacity, presentation as session1 } from '@learning-material/session-1/slides';
import { extraLeakageSlides, presentation as session2 } from '@learning-material/session-2/slides';
import { presentation as session3 } from '@learning-material/session-3/slides';
import { ShortDatasetPicture } from './ShortDatasetPicture';

// Part 3 of the seminar on models and evaluation. Most slides are taken from the autumn 2026 webinar sessions and the
// guide to reading the metrics together; the slides written here frame them and add what a short dataset limits.
// Baseline models, comparing with a baseline and evaluating many models are Part 4 (seminar-comparing-models).

const TITLE = N_('Evaluating models');
const LABEL = N_('Part 3');
const SUMMARY = N_('What to evaluate in a forecast and how: backtesting, overfitting, evaluation plots and metrics, and what a small dataset can tell you.');
const PARTS = [N_('What we evaluate'), N_('How we evaluate'), N_('Plots and metrics')];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={i18n.t(question)} />,
});

/** Session 1's model capacity demo, under the name of what it demonstrates. */
const overfitting: Slide = {
    ...modelCapacity({
        title: N_('Overfitting'),
        kicker: N_('Demo'),
        heading: N_('Overfitting'),
        lede: N_('A model that uses more past months fits the training years better and better. Its forecasts for the year it never saw first get better, then worse.'),
        note: N_('A small model made for teaching, not one of Chap’s'),
    }),
    part: 1,
};

export const presentation: Presentation = {
    slug: 'seminar-evaluation',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('What you will be able to do'),
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Today')} title={i18n.t('By the end of this part you can…')} />
                    <Goals
                        step={step}
                        items={[
                            rich(i18n.t('Say what a metric looks at: the <strong>median</strong>, the <strong>whole forecast</strong>, or the <strong>decision</strong> the forecast leads to.')),
                            rich(i18n.t('Explain how a <strong>backtest</strong> works, and why testing a model on data it has seen gives a score that is too good.')),
                            rich(i18n.t('Say what an evaluation on a <strong>short dataset</strong> can and cannot tell you.')),
                            rich(i18n.t('Read an <strong>evaluation plot</strong> and the <strong>metrics</strong> together.')),
                        ]}
                    />
                </>
            ),
        },

        // Part 1: what a forecast can be judged on ------------------------------------------------------------------
        section(0, N_('What does it mean that a forecast is good?')),
        {
            title: N_('Three ways to judge a forecast'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Three ways to judge a forecast')}
                        lede={i18n.t('An evaluation compares forecasts for past periods with what was reported. What it compares can differ.')}
                    />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>One number per period.</strong> Take the median forecast and ask how far it was from what was reported. Metrics: MAE, RMSE.')),
                            rich(i18n.t('<strong>The whole forecast.</strong> Take all the possible values and ask whether they were close, and whether the band was as wide as it should be. Metrics: CRPS, the Winkler score, coverage.')),
                            rich(i18n.t('<strong>The decision.</strong> Ask whether the forecast would have led to the right action: an alert before an outbreak, or the right org units first. Metrics: outbreak metrics, org unit ranking.')),
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 3 ? 'reveal-hidden' : undefined} aria-hidden={step < 3 || undefined}>
                        <Callout>
                            <p>{i18n.t('The same forecast can do well on one and badly on another. Which one matters depends on what the forecast is used for.')}</p>
                        </Callout>
                    </div>
                </>
            ),
        },
        ...takeSlides(session1, ['What a metric is'], 0),
        // One number per period: the median against what was reported.
        ...takeSlides(session2, ['Reading the bands', 'Working out the MAE metric by hand'], 0),
        // The whole forecast: every possible value, then whether the band is as wide as it should be.
        ...takeSlides(session2, ['CRPS: MAE for many samples'], 0),
        ...takeSlides(session3, ['Too certain and too uncertain'], 0),
        // The decision: alerts, and the order of org units. Part 2 of the seminar explained the decisions themselves.
        ...takeSlides(session1, ['Outbreak metrics', 'Ranking org units'], 0),
        {
            title: N_('Check: what does the metric look at?'),
            part: 0,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('What does the metric look at?')} />
                    <Quiz
                        question={i18n.t('Two models have the same median forecast every week. One has a much wider band than the other. Which metric cannot tell them apart?')}
                        options={[
                            { label: 'MAE', correct: true, explanation: i18n.t('MAE uses only the median, and the medians are the same.') },
                            { label: 'CRPS', explanation: i18n.t('CRPS uses all the possible values, so the width of the band changes the score.') },
                            { label: i18n.t('Coverage'), explanation: i18n.t('Coverage counts how often what was reported is inside the band, so the width of the band matters to it.') },
                        ]}
                    />
                </>
            ),
        },

        // Part 2: how the forecasts that get scored are made ------------------------------------------------------
        section(1, N_('How do we test a model on data it has not seen?')),
        overfitting,
        ...takeSlides(session1, ['How a backtest works'], 1),
        // Data leakage as a picture, leave-one-out as a picture, and the demo of what leave-one-out does to a score.
        ...extraLeakageSlides.map((slide): Slide => ({ ...slide, part: 1 })),
        {
            title: N_('A backtest and leave-one-out side by side'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('A backtest and leave-one-out side by side')}
                        lede={i18n.t('Both hide some data from the model and forecast it. They differ in what the model is allowed to see.')}
                    />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">{i18n.t('Leave-one-out')}</th><th scope="col">{i18n.t('Backtest')}</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">{i18n.t('Trains on')}</th><td>{i18n.t('Everything except the period it forecasts')}</td><td className="ok">{i18n.t('Only what came before the pretended now-point')}</td></tr>
                            <tr><th scope="row">{i18n.t('Like a real forecast?')}</th><td>{i18n.t('No: a real forecast never has later data')}</td><td className="ok">{i18n.t('Yes')}</td></tr>
                            <tr><th scope="row">{i18n.t('The score')}</th><td>{i18n.t('Looks better than the model is')}</td><td className="ok">{i18n.t('Closer to what you get in use')}</td></tr>
                            <tr><th scope="row">{i18n.t('Forecasts to score')}</th><td>{i18n.t('One for every period in the data')}</td><td>{i18n.t('Only for the last part of the data')}</td></tr>
                        </tbody>
                    </table>
                    <Note>{i18n.t('The pretended now-point is the point in the past a backtest pretends to stand at. Chap evaluates with backtests. The price is the last row: fewer forecasts to score.')}</Note>
                </>
            ),
        },
        {
            title: N_('What a short dataset limits'),
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('What a short dataset limits')}
                        lede={i18n.t('A backtest needs data to train on before the first forecast. Only what is left can be forecast and scored.')}
                    />
                    <ShortDatasetPicture />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Few forecasts to score.</strong> With Chap’s default settings for monthly data (7 pretended now-points, one month apart, each forecasting 3 months ahead), every scored forecast is in the last 9 months of the data.')),
                            rich(i18n.t('<strong>Less than one year.</strong> Nine months do not cover a whole year, so part of the season is never tested. A model can look good because those months were easy, or bad because of one unusual outbreak.')),
                            rich(i18n.t('<strong>More now-points need more data.</strong> Each pretended now-point further back leaves less data to train on before it. With two years of data there is little room.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Check: where does the score come from?'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('Where does the score come from?')} />
                    <Quiz
                        question={i18n.t('A model is trained on all five years of data. Then its forecasts for the last year are compared with what was reported, and the score is very good. What can you conclude?')}
                        options={[
                            { label: i18n.t('The model will forecast next year well'), explanation: i18n.t('Not from this: the model had already seen the year it was tested on.') },
                            { label: i18n.t('Very little: this is data leakage'), correct: true, explanation: i18n.t('The forecast year was in the training data, so the score looks better than the model is. A backtest trains only on what came before.') },
                            { label: i18n.t('The model is overfitted'), explanation: i18n.t('It may be, but this test cannot show it either way. Only a test on data the model has not seen can.') },
                        ]}
                    />
                </>
            ),
        },

        // Part 3: reading the result ------------------------------------------------------------------------------
        section(2, N_('When do you look at the plot, and when at the number?')),
        ...takeSlides(session1, ['Reading the evaluation plot', 'Good and bad'], 2),
        ...takeSlides(metricsTogether, ['Do they agree?', 'Why they disagree'], 2),
        ...takeSlides(session2, ['What a plot shows and what a metric shows'], 2),
        {
            title: N_('Take home'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            rich(i18n.t('A metric looks at the <strong>median</strong>, the <strong>whole forecast</strong> or the <strong>decision</strong>. Pick the ones that fit what the forecast is used for.')),
                            rich(i18n.t('A model must be tested on data it has <strong>not seen</strong>. A backtest trains only on what came before the period it forecasts; leave-one-out also trains on later data.')),
                            rich(i18n.t('A <strong>short dataset</strong> gives few forecasts to score, from less than one year. Read such an evaluation with care.')),
                            rich(i18n.t('<strong>Metrics to compare, plots to understand.</strong> When the metrics disagree, ask which question matters for the decision.')),
                            i18n.t('Next, in Part 4: baseline models, and what to watch for when you evaluate many models.'),
                        ]}
                    />
                </>
            ),
        },
    ],
};
