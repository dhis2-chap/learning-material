import { Card, Cards, Discussion, Goals, Heading, Note, SectionSlide, Takeaways, reuseSlides, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { presentation as metricsTogether } from '@learning-material/metrics-together/slides';
import {
    BacktestGallery,
    BacktestTimeline,
    BaselineRules,
    HowRulesPredict,
    MetricPlayground,
    ReadingEvaluationPlot,
    ScaleComparison,
} from '@learning-material/teaching';

const data = SYNTHETIC_DISTRICT;
const BENCHMARKS = 'https://modeling.edvinas.no/#/evaluate/benchmarks';
/** The hands-on follow-up: the same tools to click through, with questions whose answers are saved. */
const PRACTICE = '../session-1-practice/';

export const PARTS = ['From package to forecast', 'Simple rules that forecast', 'Reading an evaluation', 'Metrics'];

const Section = ({ part, title, question }: { part: number; title: string; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={title} question={question} />
);

/** Comparing with the baseline and the risk of many evaluations, as the metrics collection explains them. */
const [againstBaseline, bestOfMany] = ['Better than the baseline?', 'The best of many'].map(
    title => reuseSlides(metricsTogether.slides.filter(slide => slide.title === title), 3)[0],
);

/**
 * Session 1, written for a 45-minute webinar. The presenter drives the "Demo" slides; participants watch, then try
 * the same tools themselves in the practice presentation.
 */
export const session1: Presentation = {
    slug: 'session-1',
    label: 'Session 1',
    title: 'Start with common sense',
    parts: PARTS,
    slides: [
        {
            title: 'Start with common sense',
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">Capacity building · Session 1</p>
                    <h1>Start with common sense</h1>
                    <p className="title-lede">How a model gets from code to forecast, how to read an evaluation, and why every model must beat a simple guess.</p>
                    <ol className="title-parts">
                        {PARTS.map((part, index) => (
                            <li key={part}><span>{index + 1}</span>{part}</li>
                        ))}
                    </ol>
                </div>
            ),
        },
        {
            title: 'What you will be able to do',
            content: () => (
                <>
                    <Heading kicker="Today" title="By the end of this session you can…" />
                    <Goals
                        items={[
                            <>Explain the steps from a <strong>modeling package</strong> to a <strong>configured</strong> and a <strong>trained model</strong>.</>,
                            <>Read an <strong>evaluation plot</strong>, and tell a good forecast from a bad one.</>,
                            <>Say what a <strong>baseline model</strong> is, and why every model is compared with one.</>,
                            <>Explain what <strong>metrics</strong> add to plots, and why picking the best of many is risky.</>,
                        ]}
                    />
                    <Note>
                        All numbers come from one made-up district, <strong>{data.name}</strong>, with six years of monthly cases (2020–2025).
                        The pattern is like malaria: a rainy-season peak around May, and a large outbreak in 2024.
                    </Note>
                </>
            ),
        },

        // Part 1 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 1: From package to forecast',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title="From package to forecast" question="What do we mean when we say “a model”?" />,
        },
        {
            title: 'From modeling package to forecast',
            part: 0,
            notes: '“Modeling package” is the new name. Chap and its documentation still say “model template” for the same thing; mention it once so people recognise it in the app.',
            content: () => (
                <>
                    <Heading title="From modeling package to forecast" lede="“The model” can mean any of these four steps. Chap keeps them apart." />
                    <div className="flow flow-4">
                        <div className="flow-step">
                            <h3>Modeling package</h3>
                            <p>The model’s code, with choices still open: which climate data, how many months back.</p>
                            <p className="muted"><code>ewars_template</code></p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step flow-step-rule">
                            <h3>Configured model</h3>
                            <p>Every choice made: rainfall only, 2 months back.</p>
                            <p className="muted"><code>ewars_template:rain_only</code></p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step">
                            <h3>Trained model</h3>
                            <p>The configured model after it has learned from your data.</p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step">
                            <h3>Forecast</h3>
                            <p>The most likely number of cases, <strong>and a range</strong> showing how sure it is.</p>
                        </div>
                    </div>
                    <Note>In Chap today you will still see <strong>model template</strong>: it is the same thing as a modeling package.</Note>
                </>
            ),
        },
        {
            title: 'Configuring and training',
            part: 0,
            notes: 'People are often confused that they never “train” a mechanistic model. It was fitted to data before it reached them, often called calibration. That fitting is training.',
            content: () => (
                <>
                    <Heading title="Two steps that are easy to miss" lede="Often you do not see them happen. They happen anyway." />
                    <Cards columns={2}>
                        <Card title="Configuring can be automatic">
                            <p>
                                Most packages come with <strong>default choices</strong>, so you get a configured model without choosing anything.
                                Some packages have <strong>only one possible configuration</strong>.
                            </p>
                        </Card>
                        <Card title="“But I never trained it”">
                            <p>
                                Some models, such as mechanistic models built on how the disease spreads, were fitted to data{' '}
                                <strong>before</strong> you got them. This is often called <strong>calibration</strong>. It is training, done earlier.
                            </p>
                        </Card>
                    </Cards>
                    <Note>Every forecast comes from a configured model that has been trained on data, whether or not you did the training.</Note>
                </>
            ),
        },

        // Part 2 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 2: Simple rules that forecast',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title="Simple rules that forecast" question="What would a sensible person guess, with just a calculator?" />,
        },
        {
            title: 'Four simple rules',
            part: 1,
            notes: 'Do not call them baselines yet. Let the room see them as forecasting models first; the name comes in part 3.',
            content: () => (
                <>
                    <Heading title="Four simple rules" lede="Each is a complete forecasting model. Each pays attention to different things." />
                    <BaselineRules />
                </>
            ),
        },
        {
            title: 'Demo: how they predict',
            part: 1,
            notes: 'Start with seasonal median for May: read out the earlier Mays and the middle one. Then seasonal shift persistence for January: last month seen times the usual change. Then the naive model: one average, a narrow band. Ask: which one would you trust for next May?',
            content: () => (
                <>
                    <Heading kicker="Demo" title="How do they actually predict?" lede="Pick a rule and a month. The numbers are the district’s own." />
                    <HowRulesPredict data={data} />
                </>
            ),
        },

        // Part 3 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 3: Reading an evaluation',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title="Reading an evaluation" question="How do we know whether a forecast is any good, without waiting a year?" />,
        },
        {
            title: 'How a backtest works',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="How a backtest works"
                        lede="Pretend it is an earlier date. Hide what came after, forecast it, then compare with what was really reported."
                    />
                    <BacktestTimeline year="2025" />
                    <Note>The model never sees the months it is tested on. Repeating from several starting points shows whether it is good in general, not lucky once.</Note>
                </>
            ),
        },
        {
            title: 'Reading the evaluation plot',
            part: 2,
            content: () => (
                <>
                    <Heading title="Reading the evaluation plot" lede="Seasonal shift persistence, tested on 2025. This is the plot Chap shows for every evaluation." />
                    <ReadingEvaluationPlot data={data} />
                </>
            ),
        },
        {
            title: 'Good and bad',
            part: 2,
            notes: 'Ask the room to say what is wrong with each of the three red ones before reading the text.',
            content: () => (
                <>
                    <Heading title="Good and bad" lede="Close is not enough, and neither is a wide band. Look at the line and the band together." />
                    <BacktestGallery data={data} />
                </>
            ),
        },
        {
            title: 'These were baseline models',
            part: 2,
            content: () => (
                <>
                    <Heading title="These four rules are Chap’s baseline models" lede="Common sense, written down. They set the bar for every other model." />
                    <Cards>
                        <Card title="What a baseline is">
                            <p>
                                A simple rule that uses only past cases and needs no choices. Chap runs the baselines{' '}
                                <strong>automatically</strong> in every evaluation, on the same data as your model.
                            </p>
                        </Card>
                        <Card title="Why compare with one">
                            <p>
                                A score means nothing on its own. If a model cannot beat a simple rule, it is not worth the extra data, effort and
                                trust.
                            </p>
                        </Card>
                        <Card title="What real models add">
                            <p>
                                Climate data such as rainfall and temperature, with their delays. Patterns learned across districts. For
                                mechanistic models, how the disease spreads.
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },

        // Part 4 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 4: Metrics',
            kind: 'section',
            part: 3,
            content: () => <Section part={3} title="Metrics" question="Why turn a plot into a number?" />,
        },
        {
            title: 'Why metrics',
            part: 3,
            content: () => (
                <>
                    <Heading title="Why metrics, not just plots?" lede="A metric turns a plot into one number, computed the same way every time." />
                    <Cards columns={2}>
                        <Card title="Plots do not scale">
                            <p>Ten models, a hundred districts, several test periods: thousands of plots. Nobody reads them all, or reads them the same way.</p>
                        </Card>
                        <Card title="Numbers can be compared">
                            <p>The same metric on the same backtest ranks models fairly, and shows how much better a model is than the baseline.</p>
                        </Card>
                    </Cards>
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">Deterministic</th><th scope="col">Probabilistic</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">Looks at</th><td>The middle line only</td><td>The whole forecast: line and band</td></tr>
                            <tr><th scope="row">Example</th><td>MAE: cases off, on average</td><td>Coverage, CRPS</td></tr>
                            <tr><th scope="row">Misses</th><td>Whether the model was honest about how unsure it was</td><td className="ok">Nothing of the forecast</td></tr>
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: 'Demo: a deterministic metric',
            part: 3,
            notes: 'Drag the real value away from the middle line: MAE grows with the distance. Widen the band: MAE does not change. That is what “deterministic” means here.',
            content: () => (
                <>
                    <Heading kicker="Demo" title="MAE: how far off was the middle line?" lede="One month, one forecast. Drag the real value, then change the band width." />
                    <MetricPlayground metric="mae" />
                </>
            ),
        },
        {
            title: 'Demo: a probabilistic metric',
            part: 3,
            notes: 'Set the real value to 120 and narrow the band: CRPS drops. Move it to 250 and narrow the band: CRPS rises. CRPS rewards being sure only when you are right.',
            content: () => (
                <>
                    <Heading kicker="Demo" title="CRPS: how good was the whole forecast?" lede="Now the band matters. Being sure pays off only when you are right." />
                    <MetricPlayground metric="crps_log1p" />
                </>
            ),
        },
        {
            title: 'CRPS or log-CRPS',
            part: 3,
            content: () => (
                <>
                    <Heading
                        title="Why Chap scores on log(1 + cases)"
                        lede="Both districts were 50% too low. In cases, the large district counts ten times as much. On the log scale they count the same."
                    />
                    <ScaleComparison metric="crps_log1p" />
                    <Note>So log-CRPS can be averaged fairly over many districts. It has no unit: read it against the baseline’s score on the same data.</Note>
                </>
            ),
        },
        againstBaseline,
        bestOfMany,
        {
            title: 'Take home',
            part: 3,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>A <strong>modeling package</strong> becomes a <strong>configured model</strong>, then a <strong>trained model</strong>. Some steps happen automatically or before you get it.</>,
                            <>Read an evaluation plot by the <strong>line and the band together</strong>: close, and honest about how unsure it is.</>,
                            <><strong>Baseline models</strong> are common-sense rules that Chap runs every time. A model must beat them.</>,
                            <><strong>Metrics</strong> make many plots comparable. Use probabilistic ones such as CRPS, and read them against the baseline.</>,
                            <>Picking the <strong>best of many</strong> evaluations flatters the winner.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Discuss and next steps',
            part: 3,
            content: () => (
                <>
                    <Heading kicker="Your turn" title="Discuss" />
                    <Discussion
                        items={[
                            'Which of the four simple rules is closest to how your team guesses next month today?',
                            'Think of an unusual year in your district. Which rule would have done best, and why?',
                            'If a new model is only a little better than the best baseline, would you trust it? What else would you want to know?',
                        ]}
                    />
                    <div className="next">
                        <p>
                            <strong>Practise on your own:</strong> the <a href={PRACTICE}>Session 1 practice</a> lets you try these tools and
                            answer a few questions. Your trainer may give you a session code.
                        </p>
                        <p>
                            <strong>See it in Chap:</strong> the <a href={BENCHMARKS} target="_blank" rel="noreferrer">benchmarks</a> in the modeling
                            workspace compare every model with the baselines.
                        </p>
                    </div>
                </>
            ),
        },
    ],
};
