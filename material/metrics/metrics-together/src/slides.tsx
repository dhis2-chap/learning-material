import { Card, Cards, Discussion, Goals, Heading, i18n, N_, Note, Quiz, rich, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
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
const TITLE = N_('Reading the metrics together');
const LABEL = N_('Metrics');
const PARTS = [N_('Six questions'), N_('When they disagree'), N_('Against the baseline')];

/** Each metric's guide, next to this presentation in the metrics folder. */
const GUIDE: Record<MetricId, string> = {
    crps_log1p: 'crps',
    winkler_score_25_75_log1p: 'winkler-score',
    mae: 'mae',
    rmse: 'rmse',
    mape: 'mape',
    coverage_10_90: 'coverage',
};
/** What each metric reads, shown under its question. */
const READS: Record<MetricId, string> = {
    crps_log1p: N_('Reads: the whole forecast'),
    winkler_score_25_75_log1p: N_('Reads: the middle band'),
    mae: N_('Reads: the middle line'),
    rmse: N_('Reads: the middle line'),
    mape: N_('Reads: the middle line'),
    coverage_10_90: N_('Reads: the light band'),
};

const Section = ({ part, question }: { part: number; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={question} />
);

export const presentation: Presentation = {
    slug: 'metrics-together',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={i18n.t('Evaluation metrics')}
                    title={i18n.t(TITLE)}
                    lede={i18n.t('The six headline metrics Chap shows on every evaluation: what each asks, when they disagree, and how to compare a model with a baseline.')}
                    parts={PARTS.map(part => i18n.t(part))}
                />
            ),
        },
        {
            title: N_('What you will be able to do'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Today')} title={i18n.t('By the end you can…')} />
                    <Goals
                        items={[
                            rich(i18n.t('Say which <strong>question</strong> each of the six headline metrics answers.')),
                            rich(i18n.t('Explain why metrics can <strong>disagree</strong> on the best model, and what that tells you.')),
                            rich(i18n.t('Read a score <strong>against a baseline</strong>: “20% better than the baseline”.')),
                        ]}
                    />
                    <Note>
                        {i18n.t(
                            'All scores come from Chap: {{models}} configured models backtested on the same simulated weekly dengue cases. Each metric also has its own short guide in this folder.',
                            { models: backtests.length },
                        )}
                    </Note>
                </>
            ),
        },
        {
            title: N_('Part 1: Six questions'),
            kind: 'section',
            part: 0,
            content: () => <Section part={0} question={i18n.t('What does each number on an evaluation actually ask?')} />,
        },
        {
            title: N_('Six metrics, six questions'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Six metrics, six questions')} lede={i18n.t('In the order Chap shows them by default. Lower is better for all but coverage.')} />
                    <Cards>
                        {METRICS.map(metric => (
                            <Card key={metric.id} title={<a href={`../${GUIDE[metric.id]}/`}>{metric.name}</a>}>
                                <p>{i18n.t(metric.question)}</p>
                                <p className="muted">{i18n.t(READS[metric.id])}</p>
                            </Card>
                        ))}
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Part 2: When they disagree'),
            kind: 'section',
            part: 1,
            content: () => <Section part={1} question={i18n.t('If the metrics pick different winners, which one is right?')} />,
        },
        {
            title: N_('Do they agree?'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('All six, for {{models}} configured models', { models: backtests.length })}
                        lede={i18n.t('Four of the six pick {{model}}. RMSE and coverage pick others.', { model: bestModel(backtests, 'crps_log1p') })}
                    />
                    <ChapMetricsScoreboard backtests={backtests} />
                </>
            ),
        },
        {
            title: N_('Why they disagree'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('They disagree because they ask different questions')} />
                    <Cards>
                        <Card title={i18n.t('Middle line only')}>
                            <p>
                                {i18n.t(
                                    'MAE, RMSE and MAPE ignore the band. {{arima}}’s middle line is closer on average, but {{multistep}}’s biggest misses are a little smaller, so RMSE picks it.',
                                    { arima: ARIMA, multistep: MULTISTEP },
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('The band too')}>
                            <p>
                                {i18n.t(
                                    'Winkler also scores the band, and CRPS scores all the predicted values. They pick {{arima}}, though its band caught fewer real values ({{arimaCoverage}}) than {{multistep}}’s ({{multistepCoverage}}).',
                                    {
                                        arima: ARIMA,
                                        arimaCoverage: score(ARIMA, 'coverage_10_90'),
                                        multistep: MULTISTEP,
                                        multistepCoverage: score(MULTISTEP, 'coverage_10_90'),
                                    },
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Coverage alone')}>
                            <p>
                                {i18n.t(
                                    'Coverage rewards a wide band, so it picks {{widest}} ({{coverage}}). On CRPS, {{ahead}} configured models score better.',
                                    {
                                        widest: bestModel(backtests, 'coverage_10_90'),
                                        coverage: score(bestModel(backtests, 'coverage_10_90'), 'coverage_10_90'),
                                        ahead: aheadOfWidest,
                                    },
                                )}
                            </p>
                        </Card>
                    </Cards>
                    <Note>
                        {i18n.t('Disagreement is information, not a problem. Ask which question matters for the decision, and never rank by coverage alone.')}
                    </Note>
                </>
            ),
        },
        {
            title: N_('Four band widths'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('The same middle line with four band widths')}
                        lede={i18n.t('Four configurations of configurable_baseline_model in Chap. Watch which metrics move, and where each one is best.')}
                    />
                    <ChapBandWidths backtests={backtests} metrics={['crps_log1p', 'winkler_score_25_75_log1p', 'coverage_10_90', 'mae']} />
                </>
            ),
        },
        {
            title: N_('Check: which metric?'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Check')} title={i18n.t('Which metric answers it?')} />
                    <Quiz
                        question={i18n.t('A district wants to know whether the forecast’s range can be trusted when they plan for a bad month. Which metric answers that most directly?')}
                        options={[
                            { label: 'MAE', explanation: i18n.t('MAE reads only the middle line. It says how close, not whether the range is honest.') },
                            {
                                label: i18n.t('Coverage 10-90'),
                                correct: true,
                                explanation: i18n.t('Yes: how often the real value landed inside the band. Then check the band is not uselessly wide.'),
                            },
                            { label: 'MAPE', explanation: i18n.t('MAPE is the middle line’s miss as a percentage. It ignores the range.') },
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Part 3: Against the baseline'),
            kind: 'section',
            part: 2,
            content: () => <Section part={2} question={i18n.t('Is {{score}} good? Compared with what?', { score: score(ARIMA, 'crps_log1p') })} />,
        },
        {
            title: N_('Better than the baseline?'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('A score means nothing without a baseline')}
                        lede={i18n.t('Chap shows how much better or worse a model scores than a baseline, in percent. Pick the reference.')}
                    />
                    <ChapSkillTable backtests={backtests} reference={BASELINE} />
                </>
            ),
        },
        {
            title: N_('The best of many'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Picking the best of many flatters the winner')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('What happens')}>
                            <p>
                                {i18n.t(
                                    'Try twenty models or settings on the same backtest and keep the best score. Part of why it won is luck in those particular months, so its score is better than it will be on new data.',
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('What to do')}>
                            <p>
                                {i18n.t(
                                    'Decide the metric before you look. Test on more than one period, such as a normal and an outbreak year. Keep a baseline in every comparison, and be wary of a winner that only just beats it.',
                                )}
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            rich(
                                i18n.t(
                                    'Each metric answers its own question: <strong>middle line</strong> (MAE, RMSE, MAPE), <strong>band</strong> (coverage, Winkler) or <strong>whole forecast</strong> (CRPS).',
                                ),
                            ),
                            rich(i18n.t('When metrics <strong>disagree</strong>, ask which question matters for the decision.')),
                            rich(i18n.t('Read error metrics next to a band metric, and <strong>never rank by coverage alone</strong>.')),
                            rich(i18n.t('Every score is read <strong>against a baseline</strong>: “20% better than the baseline”.')),
                            rich(i18n.t('Test over <strong>more than one period</strong>, and distrust the best of many tries.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Discuss'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your turn')} title={i18n.t('Discuss')} />
                    <Discussion
                        items={[
                            i18n.t('For the decisions your team makes with a forecast, which question matters most: how close, how honest, or how big the worst miss?'),
                            i18n.t('Your districts have very different sizes. Which metrics would you compare across them, and which not?'),
                            i18n.t('A new model is 5% better than the baseline on CRPS but worse on coverage. Would you use it? What else would you check?'),
                        ]}
                    />
                </>
            ),
        },
    ],
};
