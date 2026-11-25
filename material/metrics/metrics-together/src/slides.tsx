import { Card, Cards, Discussion, Goals, Heading, Note, Quiz, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import {
    ChapBandWidths,
    ChapMetricsScoreboard,
    ChapSkillTable,
    METRICS,
    bestModel,
    chapScore,
    formatChapScore,
    rankByChapScore,
    type MetricId,
} from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const BASELINE = 'configurable_baseline_model:baseline';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));
/** How many configured models score better on CRPS (log1p) than the one with the best coverage. */
const aheadOfWidest = rankByChapScore(backtests, 'crps_log1p').findIndex(item => item.model === bestModel(backtests, 'coverage_10_90'));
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
                        All scores come from Chap: {backtests.length} configured models backtested on the same simulated weekly dengue cases.
                        Each metric also has its own short guide in this folder.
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
            content: () => (
                <>
                    <Heading
                        title={`All six, for ${backtests.length} configured models`}
                        lede={`Four of the six pick ${bestModel(backtests, 'crps_log1p')}. RMSE and coverage pick others.`}
                    />
                    <ChapMetricsScoreboard backtests={backtests} />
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
                            <p>
                                MAE, RMSE and MAPE ignore the band. {ARIMA}’s middle line is closer on average, but {MULTISTEP}’s biggest
                                misses are a little smaller, so RMSE picks it.
                            </p>
                        </Card>
                        <Card title="The band too">
                            <p>
                                Winkler also scores the band, and CRPS scores all the predicted values. They pick {ARIMA}, though its band caught fewer real values (
                                {score(ARIMA, 'coverage_10_90')}) than {MULTISTEP}’s ({score(MULTISTEP, 'coverage_10_90')}).
                            </p>
                        </Card>
                        <Card title="Coverage alone">
                            <p>
                                Coverage rewards a wide band, so it picks {bestModel(backtests, 'coverage_10_90')} (
                                {score(bestModel(backtests, 'coverage_10_90'), 'coverage_10_90')}). On CRPS, {aheadOfWidest} configured
                                models score better.
                            </p>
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
            title: 'Four band widths',
            part: 1,
            content: () => (
                <>
                    <Heading title="The same middle line with four band widths" lede="Four configurations of configurable_baseline_model in Chap. Watch which metrics move, and where each one is best." />
                    <ChapBandWidths backtests={backtests} metrics={['crps_log1p', 'winkler_score_25_75_log1p', 'coverage_10_90', 'mae']} />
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
            content: () => <Section part={2} question={`Is ${score(ARIMA, 'crps_log1p')} good? Compared with what?`} />,
        },
        {
            title: 'Better than the baseline?',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="A score means nothing without a baseline"
                        lede="Chap shows how much better or worse a model scores than a baseline, in percent. Pick the reference."
                    />
                    <ChapSkillTable backtests={backtests} reference={BASELINE} />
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
