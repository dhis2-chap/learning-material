import { Card, Cards, Discussion, Goals, Heading, Note, Quiz, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BandStretch, METRICS, MetricsScoreboard, SkillTable, type MetricId } from '@learning-material/teaching';

const data = SYNTHETIC_DISTRICT;
const TITLE = 'Reading the metrics together';
const PARTS = ['Six questions', 'When they disagree', 'Against the baseline'];

/** Each metric's guide, next to this presentation in the metrics folder. */
const GUIDE: Record<MetricId, string> = {
    crps_log1p: 'crps',
    winkler_score_25_75_log1p: 'winkler-score',
    mae: 'mae',
    rmse: 'rmse',
    mape: 'mape',
    coverage_10_90: 'coverage',
};
const READS: Record<MetricId, string> = {
    crps_log1p: 'The whole forecast',
    winkler_score_25_75_log1p: 'The middle band',
    mae: 'The middle line',
    rmse: 'The middle line',
    mape: 'The middle line',
    coverage_10_90: 'The light band',
};

const Section = ({ part, question }: { part: number; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />
);

export const presentation: Presentation = {
    slug: 'metrics-together',
    label: 'Metrics',
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow="Evaluation metrics"
                    title={TITLE}
                    lede="The six headline metrics Chap shows on every evaluation: what each asks, when they disagree, and how to compare a model with a baseline."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'What you will be able to do',
            content: () => (
                <>
                    <Heading kicker="Today" title="By the end you can…" />
                    <Goals
                        items={[
                            <>Say which <strong>question</strong> each of the six headline metrics answers.</>,
                            <>Explain why metrics can <strong>disagree</strong> on the best model, and what that tells you.</>,
                            <>Read a score <strong>against a baseline</strong>: “20% better than the baseline”.</>,
                        ]}
                    />
                    <Note>
                        All numbers come from {data.name}, the made-up district from Session 1, and its backtest of the four baselines. Each
                        metric also has its own short guide in this folder.
                    </Note>
                </>
            ),
        },
        {
            title: 'Part 1: Six questions',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} question="What does each number on an evaluation actually ask?" />,
        },
        {
            title: 'Six metrics, six questions',
            part: 0,
            notes: 'Three read only the middle line, two read a band, one reads the whole forecast. Click a title to open its guide.',
            content: () => (
                <>
                    <Heading title="Six metrics, six questions" lede="In the order Chap shows them by default. Lower is better for all but coverage." />
                    <Cards>
                        {METRICS.map(metric => (
                            <Card key={metric.id} title={<a href={`../${GUIDE[metric.id]}/`}>{metric.name}</a>}>
                                <p>{metric.question}</p>
                                <p className="muted">Reads: {READS[metric.id].toLowerCase()}</p>
                            </Card>
                        ))}
                    </Cards>
                </>
            ),
        },
        {
            title: 'Part 2: When they disagree',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} question="If the metrics pick different winners, which one is right?" />,
        },
        {
            title: 'Do they agree?',
            part: 1,
            notes: 'Start with 2025. MAE and RMSE pick seasonal median by about one case; CRPS, Winkler and MAPE pick seasonal shift persistence. Then switch to 2024: every error metric picks persistence. Coverage picks global median in both years, because its band is widest.',
            content: () => (
                <>
                    <Heading
                        title="All six, for the four baselines"
                        lede="Switch the year. In the normal year they split; in the outbreak year the error metrics agree."
                    />
                    <MetricsScoreboard data={data} />
                </>
            ),
        },
        {
            title: 'Why they disagree',
            part: 1,
            content: () => (
                <>
                    <Heading title="They disagree because they ask different questions" />
                    <Cards>
                        <Card title="Middle line only">
                            <p>MAE, RMSE and MAPE ignore the band. In 2025 seasonal median’s middle line was slightly closer, so they pick it.</p>
                        </Card>
                        <Card title="The band too">
                            <p>CRPS and Winkler also score the band. Seasonal median’s band was too narrow: only 42% of real values inside.</p>
                        </Card>
                        <Card title="Coverage alone">
                            <p>Coverage rewards a wide band, so it picks global median, the least useful forecast of the four.</p>
                        </Card>
                    </Cards>
                    <Note>
                        Disagreement is information, not a problem. Ask which question matters for the decision, and never rank by coverage
                        alone.
                    </Note>
                </>
            ),
        },
        {
            title: 'Stretch the band',
            part: 1,
            notes: 'Pick seasonal median and drag the band wider. Coverage rises the whole way. CRPS and Winkler improve up to about 2× and then get worse. MAE never moves.',
            content: () => (
                <>
                    <Heading title="Make every band wider or narrower" lede="The middle line stays put. Watch which metrics move, and where each one is best." />
                    <BandStretch data={data} metrics={['crps_log1p', 'winkler_score_25_75_log1p', 'coverage_10_90', 'mae']} />
                </>
            ),
        },
        {
            title: 'Check: which metric?',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Check" title="Which metric answers it?" />
                    <Quiz
                        question="A district wants to know whether the forecast’s range can be trusted when they plan for a bad month. Which metric answers that most directly?"
                        options={[
                            { label: 'MAE', explanation: 'MAE reads only the middle line. It says how close, not whether the range is honest.' },
                            { label: 'Coverage 10-90', correct: true, explanation: 'Yes: how often the real value landed inside the band. Then check the band is not uselessly wide.' },
                            { label: 'MAPE', explanation: 'MAPE is the middle line’s miss as a percentage. It ignores the range.' },
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Part 3: Against the baseline',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} question="Is 0.14 good? Compared with what?" />,
        },
        {
            title: 'Better than the baseline?',
            part: 2,
            notes: 'Pick seasonal median as the reference: persistence is better on most metrics in 2025, and much better in 2024. Pick global median: both seasonal baselines are far better. The same model can look good or bad depending on the reference.',
            content: () => (
                <>
                    <Heading
                        title="A score means nothing without a baseline"
                        lede="Chap shows how much better or worse a model scores than a baseline, in percent. Pick the reference."
                    />
                    <SkillTable data={data} />
                </>
            ),
        },
        {
            title: 'The best of many',
            part: 2,
            content: () => (
                <>
                    <Heading title="Picking the best of many flatters the winner" />
                    <Cards columns={2}>
                        <Card title="What happens">
                            <p>
                                Try twenty models or settings on the same backtest and keep the best score. Part of why it won is luck in those
                                particular months, so its score is better than it will be on new data.
                            </p>
                        </Card>
                        <Card title="What to do">
                            <p>Decide the metric before you look. Test on more than one period, such as a normal and an outbreak year. Keep a
                                baseline in every comparison, and be wary of a winner that only just beats it.</p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Take home',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>Each metric answers its own question: <strong>middle line</strong> (MAE, RMSE, MAPE), <strong>band</strong> (coverage, Winkler) or <strong>whole forecast</strong> (CRPS).</>,
                            <>When metrics <strong>disagree</strong>, ask which question matters for the decision.</>,
                            <>Read error metrics next to a band metric, and <strong>never rank by coverage alone</strong>.</>,
                            <>Every score is read <strong>against a baseline</strong>: “20% better than the baseline”.</>,
                            <>Test over <strong>more than one period</strong>, and distrust the best of many tries.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Discuss',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Your turn" title="Discuss" />
                    <Discussion
                        items={[
                            'For the decisions your team makes with a forecast, which question matters most: how close, how honest, or how big the worst miss?',
                            'Your districts have very different sizes. Which metrics would you compare across them, and which not?',
                            'A new model is 5% better than the baseline on CRPS but worse on coverage. Would you use it? What else would you check?',
                        ]}
                    />
                </>
            ),
        },
    ],
};
