import { Callout, Goals, Heading, Note, Points, Quiz, SectionSlide, Takeaways, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as metricsTogether } from '@learning-material/metrics-together/slides';
import { modelCapacity, presentation as session1 } from '@learning-material/session-1/slides';
import { extraLeakageSlides, presentation as session2 } from '@learning-material/session-2/slides';
import { presentation as session3 } from '@learning-material/session-3/slides';
import { ShortDatasetPicture } from './ShortDatasetPicture';

// Part 3 of the seminar on models and evaluation. Most slides are taken from the autumn 2026 webinar sessions and the
// guide to reading the metrics together; the slides written here frame them and add what a short dataset limits.
// Baseline models, comparing with a baseline and evaluating many models are Part 4 (seminar-comparing-models).

const TITLE = 'Evaluating models';
const LABEL = 'Part 3';
const SUMMARY = 'What to evaluate in a forecast and how: backtesting, overfitting, evaluation plots and metrics, and what a small dataset can tell you.';
const PARTS = ['What we evaluate', 'How we evaluate', 'Plots and metrics'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** Session 1's model capacity demo, under the name of what it demonstrates. */
const overfitting: Slide = {
    ...modelCapacity({
        title: 'Overfitting',
        kicker: 'Demo',
        heading: 'Overfitting',
        lede: 'A model that uses more past months fits the training years better and better. Its forecasts for the year it never saw first get better, then worse.',
        note: 'A small model made for teaching, not one of Chap’s',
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
            content: () => <TitleSlide eyebrow={LABEL} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'What you will be able to do',
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Today" title="By the end of this part you can…" />
                    <Goals
                        step={step}
                        items={[
                            <>Say what a metric looks at: the <strong>median</strong>, the <strong>whole forecast</strong>, or the <strong>decision</strong> the forecast leads to.</>,
                            <>Explain how a <strong>backtest</strong> works, and why testing a model on data it has seen gives a score that is too good.</>,
                            <>Say what an evaluation on a <strong>short dataset</strong> can and cannot tell you.</>,
                            <>Read an <strong>evaluation plot</strong> and the <strong>metrics</strong> together.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 1: what a forecast can be judged on ------------------------------------------------------------------
        section(0, 'What does it mean that a forecast is good?'),
        {
            title: 'Three ways to judge a forecast',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title="Three ways to judge a forecast"
                        lede="An evaluation compares forecasts for past periods with what was reported. What it compares can differ."
                    />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>One number per period.</strong> Take the median forecast and ask how far it was from what was reported.
                                Metrics: MAE, RMSE.
                            </>,
                            <>
                                <strong>The whole forecast.</strong> Take all the possible values and ask whether they were close, and whether the
                                band was as wide as it should be. Metrics: CRPS, the Winkler score, coverage.
                            </>,
                            <>
                                <strong>The decision.</strong> Ask whether the forecast would have led to the right action: an alert before an
                                outbreak, or the right org units first. Metrics: outbreak metrics, org unit ranking.
                            </>,
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 3 ? 'reveal-hidden' : undefined} aria-hidden={step < 3 || undefined}>
                        <Callout>
                            <p>The same forecast can do well on one and badly on another. Which one matters depends on what the forecast is used for.</p>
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
            title: 'Check: what does the metric look at?',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="What does the metric look at?" />
                    <Quiz
                        question="Two models have the same median forecast every week. One has a much wider band than the other. Which metric cannot tell them apart?"
                        options={[
                            { label: 'MAE', correct: true, explanation: 'MAE uses only the median, and the medians are the same.' },
                            { label: 'CRPS', explanation: 'CRPS uses all the possible values, so the width of the band changes the score.' },
                            { label: 'Coverage', explanation: 'Coverage counts how often what was reported is inside the band, so the width of the band matters to it.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 2: how the forecasts that get scored are made ------------------------------------------------------
        section(1, 'How do we test a model on data it has not seen?'),
        overfitting,
        ...takeSlides(session1, ['How a backtest works'], 1),
        // Data leakage as a picture, leave-one-out as a picture, and the demo of what leave-one-out does to a score.
        ...extraLeakageSlides.map((slide): Slide => ({ ...slide, part: 1 })),
        {
            title: 'A backtest and leave-one-out side by side',
            part: 1,
            content: () => (
                <>
                    <Heading
                        title="A backtest and leave-one-out side by side"
                        lede="Both hide some data from the model and forecast it. They differ in what the model is allowed to see."
                    />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">Leave-one-out</th><th scope="col">Backtest</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">Trains on</th><td>Everything except the period it forecasts</td><td className="ok">Only what came before the pretended now-point</td></tr>
                            <tr><th scope="row">Like a real forecast?</th><td>No: a real forecast never has later data</td><td className="ok">Yes</td></tr>
                            <tr><th scope="row">The score</th><td>Looks better than the model is</td><td className="ok">Closer to what you get in use</td></tr>
                            <tr><th scope="row">Forecasts to score</th><td>One for every period in the data</td><td>Only for the last part of the data</td></tr>
                        </tbody>
                    </table>
                    <Note>The pretended now-point is the point in the past a backtest pretends to stand at. Chap evaluates with backtests. The price is the last row: fewer forecasts to score.</Note>
                </>
            ),
        },
        {
            title: 'What a short dataset limits',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title="What a short dataset limits"
                        lede="A backtest needs data to train on before the first forecast. Only what is left can be forecast and scored."
                    />
                    <ShortDatasetPicture />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>Few forecasts to score.</strong> With Chap’s default settings for monthly data (7 pretended now-points, one month apart,
                                each forecasting 3 months ahead), every scored forecast is in the last 9 months of the data.
                            </>,
                            <>
                                <strong>Less than one year.</strong> Nine months do not cover a whole year, so part of the season is never tested. A model can
                                look good because those months were easy, or bad because of one unusual outbreak.
                            </>,
                            <>
                                <strong>More now-points need more data.</strong> Each pretended now-point further back leaves less data to train on
                                before it. With two years of data there is little room.
                            </>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Check: where does the score come from?',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Where does the score come from?" />
                    <Quiz
                        question="A model is trained on all five years of data. Then its forecasts for the last year are compared with what was reported, and the score is very good. What can you conclude?"
                        options={[
                            { label: 'The model will forecast next year well', explanation: 'Not from this: the model had already seen the year it was tested on.' },
                            { label: 'Very little: this is data leakage', correct: true, explanation: 'The forecast year was in the training data, so the score looks better than the model is. A backtest trains only on what came before.' },
                            { label: 'The model is overfitted', explanation: 'It may be, but this test cannot show it either way. Only a test on data the model has not seen can.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 3: reading the result ------------------------------------------------------------------------------
        section(2, 'When do you look at the plot, and when at the number?'),
        ...takeSlides(session1, ['Reading the evaluation plot', 'Good and bad'], 2),
        ...takeSlides(metricsTogether, ['Do they agree?', 'Why they disagree'], 2),
        ...takeSlides(session2, ['What a plot shows and what a metric shows'], 2),
        {
            title: 'Take home',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>A metric looks at the <strong>median</strong>, the <strong>whole forecast</strong> or the <strong>decision</strong>. Pick the ones that fit what the forecast is used for.</>,
                            <>A model must be tested on data it has <strong>not seen</strong>. A backtest trains only on what came before the period it forecasts; leave-one-out also trains on later data.</>,
                            <>A <strong>short dataset</strong> gives few forecasts to score, from less than one year. Read such an evaluation with care.</>,
                            <><strong>Metrics to compare, plots to understand.</strong> When the metrics disagree, ask which question matters for the decision.</>,
                            <>Next, in Part 4: baseline models, and what to watch for when you evaluate many models.</>,
                        ]}
                    />
                </>
            ),
        },
    ],
};
