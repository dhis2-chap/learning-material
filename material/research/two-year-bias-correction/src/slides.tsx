import { Heading, i18n, N_, Note, Points, rich, SectionSlide, takeSlides, TitleSlide, type Presentation, type Slide } from '@learning-material/deck';
import { presentation as bbcCv } from '@learning-material/selection-bias-bbc-cv/slides';
import { BySize, Decomposition, EstimatesDiagram, GridTable, NAMED_POOLS, RmseByPool, WindowsChart } from './charts';
import { COUNTRIES, difference, fmt, pool, repositoryAt, RESULTS, type Country } from './results';

// A research note, not a lesson: early results of the team's research on evaluation protocols, laid out as a short
// paper (question, findings, method, results, threats to validity, data and code, versions). The numbers come from
// src/data/results.json, exported by the study's code at the commit in presentation.yaml; never write them by hand.

const TITLE = N_('How well will the selected model do next year?');
const LABEL = N_('Research note');
const VERSION = 1;
const DATE = '2026-12-19';
const DATA_URL = `https://chap-sandbox.dhis2.org/research-data/two-year-bias-correction/v${VERSION}/`;
const ESTIMATOR_PR = 'https://github.com/dhis2-chap/chap-core/pull/939';
const METRICS_PR = 'https://github.com/dhis2-chap/chap-core/pull/1018';
const CH_DATA = 'https://github.com/dhis2/climate-health-data/tree/af362d5';
const PARTS = [N_('Question and method'), N_('Results'), N_('Limits, data and code')];

const { setup } = RESULTS;
/** "a to b" over the values, or one value when they round alike. */
const range = (values: number[], signed = true) => {
    const low = Math.min(...values);
    const high = Math.max(...values);
    return low.toFixed(3) === high.toFixed(3) ? fmt(low, signed) : `${fmt(low, signed)} to ${fmt(high, signed)}`;
};
const share = (x: number) => `${Math.round(x * 100)}%`;
const GRID_POOLS = ['dar_grid', 'train60_7_dar_grid', 'full_dar_grid'];
const vsHoldout = NAMED_POOLS.map(id => difference(id, 'all', 'holdout'));
const vsNaiveGrid = GRID_POOLS.map(id => difference(id, 'all', 'naive'));
const vietnamVsHoldout = NAMED_POOLS.map(id => difference(id, 'vietnam', 'holdout'));
const decomposition = (poolId: string, country: Country) => {
    const found = RESULTS.decomposition.find(d => d.pool === poolId && d.country === country);
    if (!found) throw new Error(`No decomposition for ${poolId}, ${country} in results.json`);
    return found;
};
const thailandShares = NAMED_POOLS.map(id => decomposition(id, 'thailand')).map(d => d.estimate / d.selection);
const smallPools = RESULTS.bySize.filter(s => s.k <= 20);
const largePools = RESULTS.bySize.filter(s => s.k >= 30);
const allModels = NAMED_POOLS.flatMap(id => COUNTRIES.map(c => pool(id).models[c]));

function titleSlide(): Slide {
    return {
        title: TITLE,
        kind: 'title',
        content: () => (
            <TitleSlide
                eyebrow={i18n.t('Research note · Early result, not peer reviewed · Version {{version}}, {{date}}', { version: VERSION, date: DATE })}
                title={i18n.t(TITLE)}
                lede={i18n.t('A country team picks the best of several forecast models on two years of backtests. We compare three ways to estimate how the picked model will do the year after, on real data from Laos, Vietnam and Thailand. The results may change; comments are welcome under each slide.')}
                parts={PARTS.map(part => i18n.t(part))}
            />
        ),
    };
}

const FINDINGS_TITLE = N_('Findings in brief');
const findings = () => [
    rich(i18n.t('<strong>Two years with chap-core’s correction beat a one-year holdout.</strong> Pooled over the three countries and in every pool of candidate models, the two-year score minus chap-core’s selection-bias estimate predicted the next-year skill of the selected model better: RMSE {{range}} lower than picking on year −2 and scoring on year −1, over {{windows}} overlapping windows.', {
        range: range(vsHoldout.map(d => -d.value), false), windows: pool('train60_7').all.windows,
    })),
    rich(i18n.t('<strong>The correction mattered once there were many similar candidates.</strong> With a grid of {{grid}} configurations of one model in the pool, it beat the uncorrected two-year score in every pool ({{range}} in RMSE). In random pools of up to 20 models it won in {{low}} to {{high}} of them; the larger pools, where it always won, all include the grid, so pool size and the grid cannot be told apart.', {
        grid: RESULTS.grid.length, range: range(vsNaiveGrid.map(d => d.value)),
        low: share(Math.min(...smallPools.map(s => s.beatsNaive))), high: share(Math.max(...smallPools.map(s => s.beatsNaive))),
    })),
    rich(i18n.t('<strong>chap-core’s estimate is smaller than the optimism we see, mostly because of drift.</strong> In Laos and Vietnam the next year was often harder for every model, which a resampling of past split points cannot see. In Thailand, where there was little drift, the estimate matched the selection part ({{low}} to {{high}} of it).', {
        low: share(Math.min(...thailandShares)), high: share(Math.max(...thailandShares)),
    })),
    rich(i18n.t('<strong>Vietnam went the other way:</strong> there the one-year holdout was the better estimate in every pool ({{range}} in RMSE for the corrected one), though the intervals include no difference.', {
        range: range(vietnamVsHoldout.map(d => d.value)),
    })),
];

const QUESTION_TITLE = N_('The question');
const question = () => [
    i18n.t('A country team has monthly backtests of several candidate models: each model retrained every month and forecasting the next month. They go on to use the model with the best score over the last two years.'),
    rich(i18n.t('How good will it be next year? Its two-year score is <strong>optimistic</strong>: the model was picked because that score was good, partly by luck. This is selection bias.')),
    i18n.t('chap-core estimates the selection bias from the backtests themselves, with a block bootstrap over the split points after BBC-CV. Is the corrected score a better guide than the simpler protocol of picking on one year and scoring on the next?'),
];

const ESTIMATES_TITLE = N_('Three estimates of next-year skill');

const SETUP_TITLE = N_('Data, models and how we score an estimate');
const setupPoints = () => [
    rich(i18n.t('<strong>Data:</strong> monthly dengue cases by province, from OpenDengue through dhis2/climate-health-data: Laos ({{laos}} provinces) and Vietnam ({{vietnam}}), 1998–2010, and Thailand ({{thailand}}), 1993–2022.', {
        laos: setup.countries.laos.provinces, vietnam: setup.countries.vietnam.provinces, thailand: setup.countries.thailand.provinces,
    })),
    rich(i18n.t('<strong>Models:</strong> pools of {{low}} to {{high}} models, each retrained every month on the last 60 months; Chap’s own backtests train once on an expanding window by default. One pool is a grid of {{grid}} configurations of deep_auto_regressive from the Chap Model Marketplace.', {
        low: Math.min(...allModels), high: Math.max(...allModels), grid: RESULTS.grid.length,
    })),
    rich(i18n.t('<strong>Score:</strong> skill against seasonal shift persistence (SSP), trained the same way: 1 − CRPS / SSP’s CRPS, with CRPS on log(1 + cases), one month ahead. Higher is better; 0 is as good as SSP.')),
    rich(i18n.t('<strong>Windows:</strong> we move the end of the two years month by month, from {{first}}: {{laos}} windows in Laos, {{vietnam}} in Vietnam and {{thailand}} in Thailand (to {{last}}). In each, the truth is the selected model’s skill over the next {{truth}} months, and an estimate’s error is the estimate minus the truth.', {
        laos: setup.countries.laos.windows, vietnam: setup.countries.vietnam.windows, thailand: setup.countries.thailand.windows, truth: setup.truthMonths,
        first: setup.countries.laos.firstCutoff, last: setup.countries.thailand.lastCutoff,
    })),
];

const WINDOWS_TITLE = N_('An estimate and the truth, window by window');
const RMSE_TITLE = N_('Pooled over three countries, two years beat one year');
const SIZE_TITLE = N_('The correction helps once there are many candidates');
const DECOMPOSITION_TITLE = N_('Where the optimism comes from');
const VIETNAM_TITLE = N_('Vietnam goes the other way');
const GRID_TITLE = N_('The deep AR grid');
const LIMITS_TITLE = N_('Threats to validity');
const NEXT_TITLE = N_('Next steps');
const CODE_TITLE = N_('Data and code');
const VERSIONS_TITLE = N_('Versions');

const vietnamPoints = () => [
    rich(i18n.t('In Vietnam the holdout had the lowest RMSE in every pool, and every estimate was <strong>optimistic</strong>, the holdout too: its bias was {{range}}, though it involves no selection on the year it scores.', {
        range: range(NAMED_POOLS.map(id => pool(id).vietnam.holdout.bias)),
    })),
    i18n.t('So the next year was harder than the two before it, for every model: drift was {{range}} in skill, most of the optimism.', {
        range: range(NAMED_POOLS.map(id => decomposition(id, 'vietnam').drift)),
    }),
    i18n.t('Drift favours the most pessimistic estimate. The holdout scores the year −2 pick, which is usually worse than the two-year pick, so it is the most pessimistic of the three.'),
    i18n.t('With {{windows}} overlapping windows, about {{years}} distinct next years, the intervals for Vietnam include no difference.', {
        windows: setup.countries.vietnam.windows, years: Math.round(setup.countries.vietnam.windows / 12),
    }),
];

const limits = () => [
    i18n.t('Three countries, and the windows overlap: each spans three years and the next one starts a month later. Laos and Vietnam have about {{years}} distinct next years each, so per-country intervals are rough.', {
        years: Math.round(setup.countries.laos.windows / 12),
    }),
    i18n.t('One horizon (one month ahead), one score (CRPS on log cases) and one baseline. Longer horizons and other scores may differ.'),
    i18n.t('The split into drift and selection assumes the selected model drifts like the average model of its pool. A model that is good in calm years may drift more.'),
    i18n.t('The pools are not a sample of anything: the grid is one model family, and the other pools are the models we happened to have.'),
    i18n.t('The backtests ran in the Chap version each model needed (2.1 or 2.6), and one model, timestral_malaria, is not published, so the 7-model pool cannot be rerun from the data up by others.'),
];

const next = () => [
    i18n.t('Estimate drift from the backtests, for example from how the models’ skill moved between earlier years, and see whether correcting for it helps where chap-core’s estimate cannot.'),
    i18n.t('Repeat on more countries and for forecasts two and three months ahead.'),
    i18n.t('Compare the protocols on the other decision: does the selected model beat the baseline next year?'),
    i18n.t('Decide whether the Modeling App should show the corrected score next to the backtest score.'),
];

export const presentation: Presentation = {
    slug: 'two-year-bias-correction',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        titleSlide(),
        {
            title: FINDINGS_TITLE,
            steps: findings().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(FINDINGS_TITLE)} />
                    <Points items={findings()} step={step} />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} question={i18n.t('What do we estimate, and how do we know whether an estimate is good?')} />,
        },
        {
            title: QUESTION_TITLE,
            part: 0,
            steps: question().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(QUESTION_TITLE)} />
                    <Points items={question()} step={step} />
                </>
            ),
        },
        {
            title: ESTIMATES_TITLE,
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(ESTIMATES_TITLE)}
                        lede={i18n.t('The model used next year is always the best over the two years together. The estimates differ in how they guess its skill next year.')} />
                    <EstimatesDiagram step={step} />
                    <Note>{i18n.t('The next three slides, from the method note on BBC-CV, show the bootstrap on made-up scores in points. Here the scores are skill against SSP, and chap-core draws 2,000 times.')}</Note>
                </>
            ),
        },
        ...takeSlides(bbcCv, ['Draw months at random', 'Pick again on the drawn months', 'Repeat the draw many times'], 0),
        {
            title: SETUP_TITLE,
            part: 0,
            steps: setupPoints().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(SETUP_TITLE)} />
                    <Points items={setupPoints()} step={step} />
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} question={i18n.t('Which estimate came closest, and why?')} />,
        },
        {
            title: WINDOWS_TITLE,
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t(WINDOWS_TITLE)}
                        lede={i18n.t('Each point is one window: the selected model’s skill over the next 12 months, and what an estimate said before. RMSE summarises the gaps.')} />
                    <WindowsChart />
                </>
            ),
        },
        {
            title: RMSE_TITLE,
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t(RMSE_TITLE)}
                        lede={i18n.t('RMSE of each estimate of next-year skill; lower is better. On the right, corrected minus holdout.')} />
                    <RmseByPool />
                    <Note>
                        {i18n.t('Over all three countries the corrected estimate was better by {{range}}, with 90% block-bootstrap intervals below zero in every pool. One year of scores is too noisy, even though the holdout is nearly unbiased.', {
                            range: range(vsHoldout.map(d => -d.value), false),
                        })}
                    </Note>
                </>
            ),
        },
        {
            title: SIZE_TITLE,
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t(SIZE_TITLE)}
                        lede={i18n.t('Random pools of 2 to 50 models, 20 of each size. Pools of 30 and 50 include the grid.')} />
                    <BySize />
                    <Note>
                        {i18n.t('With up to 20 models the correction beat the uncorrected score in {{low}} to {{high}} of random pools; with 30 and 50, in {{large}}. The optimism grows with the pool, and chap-core’s estimate grows with it but stays below.', {
                            low: share(Math.min(...smallPools.map(s => s.beatsNaive))),
                            high: share(Math.max(...smallPools.map(s => s.beatsNaive))),
                            large: share(Math.min(...largePools.map(s => s.beatsNaive))),
                        })}
                    </Note>
                </>
            ),
        },
        {
            title: DECOMPOSITION_TITLE,
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t(DECOMPOSITION_TITLE)}
                        lede={i18n.t('Drift is the average model’s two-year minus next-year skill; selection is the rest of the optimism. chap-core’s estimate targets selection only.')} />
                    <Decomposition />
                </>
            ),
        },
        {
            title: VIETNAM_TITLE,
            part: 1,
            steps: vietnamPoints().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(VIETNAM_TITLE)} />
                    <Points items={vietnamPoints()} step={step} />
                </>
            ),
        },
        {
            title: GRID_TITLE,
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t(GRID_TITLE)}
                        lede={i18n.t('Skill against SSP of the {{n}} configurations, by dropout and peak learning rate: the mean over context length and size, with the lowest and highest.', { n: RESULTS.grid.length })} />
                    <GridTable />
                    <Note>
                        {i18n.t('Dropout matters most. The grid adds many near-identical candidates with noisy scores, which makes the two-year pick more optimistic.')}
                    </Note>
                </>
            ),
        },
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={i18n.t(PARTS[2])} question={i18n.t('What could make these results wrong, and how can you check them?')} />,
        },
        {
            title: LIMITS_TITLE,
            part: 2,
            steps: limits().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(LIMITS_TITLE)} />
                    <Points items={limits()} step={step} />
                </>
            ),
        },
        {
            title: NEXT_TITLE,
            part: 2,
            steps: next().length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t(NEXT_TITLE)} />
                    <Points items={next()} step={step} />
                </>
            ),
        },
        {
            title: CODE_TITLE,
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t(CODE_TITLE)} lede={i18n.t('Every number can be recomputed from the published backtest scores. The backtests themselves can be rerun from the data, except for timestral_malaria.')} />
                    <ul className="note-links">
                        <li>{rich(i18n.t('Code, at the commit these results come from: <link>dhis2-chap/validation-evaluation</link>'), { link: <a href={repositoryAt()} /> })}</li>
                        <li>{rich(i18n.t('Data: <link>the BenchmarkMetrics files and per-window results</link>'), { link: <a href={DATA_URL} /> })}</li>
                        <li>{rich(i18n.t('The selection-bias estimate in chap-core: <link>pull request 939</link>, merged'), { link: <a href={ESTIMATOR_PR} /> })}</li>
                        <li>{rich(i18n.t('BenchmarkMetrics in chap-core: <link>pull request 1018</link>, open; the code is pinned to its commit'), { link: <a href={METRICS_PR} /> })}</li>
                        <li>{rich(i18n.t('Input data: <link>dhis2/climate-health-data</link>'), { link: <a href={CH_DATA} /> })}</li>
                    </ul>
                    <pre className="note-code">{`uv sync --group benchmark
scripts/fetch_data.sh
uv run --group benchmark python scripts/two_year_bias_correction_pools.py`}</pre>
                    <p className="note-source">{i18n.t('Exported by {{script}} at commit {{commit}}.', { script: RESULTS.source.script, commit: RESULTS.source.commit.slice(0, 8) })}</p>
                </>
            ),
        },
        {
            title: VERSIONS_TITLE,
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t(VERSIONS_TITLE)} />
                    <table className="note-table">
                        <tbody>
                            <tr>
                                <td>{i18n.t('Version {{version}}', { version: 1 })}</td>
                                <td>{'2026-12-19'}</td>
                                <td>{i18n.t('First version: {{pools}} model pools including the deep AR grid, and the split into drift and selection.', { pools: NAMED_POOLS.length })}</td>
                            </tr>
                        </tbody>
                    </table>
                </>
            ),
        },
    ],
};
