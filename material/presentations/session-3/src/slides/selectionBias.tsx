import './selectionBias.css';
import type { ReactNode } from 'react';
import { Callout, Heading, Points, type Slide } from '@learning-material/deck';
import { metricName } from '@learning-material/teaching';
import { BenchmarkSelectionBias, BenchmarkTable, SelectionBiasSummary, type BenchmarkTableRun } from '@chap-blocks/ui/tables';
import { OptimizationDirection, type MetricInfo, type SelectionBias } from '@chap-blocks/api';
import { estimateOf, EXAMPLE, percent, percent1, points, settlesFrom, SHIFTS_EXAMPLE, SHIFTS_ONLY_EXAMPLE } from './selectionBias.data';

// Part 2, after the experiments from Session 2: Chap can estimate how much the score of the picked model flatters it.
// The method the session presents is the bootstrap over split points (BBC-CV, chap-core#939, in review on 2026-11-25);
// it is explained with slides taken from the method note for-trainers/selection-bias-bbc-cv (see ../slides.tsx). The
// numbers are not from a Chap server: they are from the team's research (selectionBias.data.ts).
// Shown in the session:
//   - `selectionBiasEvaluation`: the evaluation in the Modeling app: the table, compared with the baseline model, and
//     the selection bias. No plots: they belong to the earlier method.
//   - `selectionBiasWhere`: what to do to get the estimate for your own evaluation.
//   - `selectionBiasRough`: how rough the estimate is.
// Kept but not shown, from the earlier method (windows of split points and a fitted line, chap-core#931 and #937,
// chap-blocks#4): `selectionBiasEvaluationWithPlots`, `selectionBiasShifts`, `selectionBiasShiftsOnly`,
// `selectionBiasHow` and `selectionBiasWindowSize`, and the four slides in evaluationToday.tsx.

const BASELINE = 'seasonal_shift_persistence';
const BASELINE_NAME = 'Baseline model (seasonal shift persistence)';
const MODEL_NAMES: Record<string, string> = {
    [BASELINE]: BASELINE_NAME,
    ar_monthly_light: 'Auto-regressive',
    mstl_arima: 'MSTL ARIMA',
    mstl_multistep: 'MSTL multistep',
    timestral: 'Timestral',
    timestral_climate: 'Timestral (climate)',
    timestral_malaria: 'Timestral (malaria)',
};
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');
/** A comparison with the baseline model with three digits, as the table writes it: 17.9%, 1.15%. */
const threeDigits = (value: number) => `${Number((value * 100).toPrecision(3))}%`;

const SOURCE_NOTE = 'Numbers from the team’s research: six models on monthly dengue cases per province in Thailand, 2017 and 2018.';

// 0 ---------------------------------------------------------------------------------------------------------------
// The real block from chap-blocks (BenchmarkSelectionBias, chap-blocks#4), filled with the research numbers in the
// shape of chap-core's selection-bias response (chap-core#931). Two evaluations: six models, and the best Timestral
// model with 20 shifted baseline models.
const METRIC = 'crps_log1p';
const metricInfo: MetricInfo = {
    id: METRIC,
    displayName: metricName(METRIC),
    sortOrder: 0,
    isSelected: true,
    optimizationDirection: OptimizationDirection.MINIMIZE,
    comparisonOp: 'skill_ratio',
};

type Example = typeof EXAMPLE | typeof SHIFTS_EXAMPLE | typeof SHIFTS_ONLY_EXAMPLE;

/** The table rows and the selection-bias response of an example; `rowsShown` keeps the best rows and the baseline model. */
const evaluationOf = (example: Example, nameOf: (model: string) => string, rowsShown?: number) => {
    const crps: Record<string, number> = example.crps;
    const ids = Object.keys(crps);
    const best = [...ids].filter(id => id !== BASELINE).sort((a, b) => crps[a] - crps[b]).slice(0, rowsShown ?? ids.length);
    const runs: BenchmarkTableRun[] = ids.filter(id => id === BASELINE || best.includes(id)).map(model => ({
        id: ids.indexOf(model),
        name: nameOf(model),
        aggregateMetrics: { [METRIC]: crps[model] },
        // Chap's skill ratio: positive is better than the baseline model.
        comparison: { [METRIC]: 1 - crps[model] / crps[BASELINE] },
    }));
    const selectionBias: SelectionBias = {
        metricId: METRIC,
        baselineModel: BASELINE,
        comparisonDescription: 'Relative improvement over the baseline model.',
        // The research evaluations forecast one month ahead, so one horizon distance is scored and no split points are
        // left out between a window and its test split points (chap-core#937).
        horizonDistances: [example.horizonDistance],
        gapSplits: 0,
        splitPeriods: example.splitPeriods,
        candidates: example.candidates.map(candidate => ({
            backtestId: ids.indexOf(candidate.model),
            configuredModelId: ids.indexOf(candidate.model),
            modelName: nameOf(candidate.model),
            validationValue: candidate.validationValue,
        })),
        selectedBacktestId: ids.indexOf(example.selectedModel),
        validationValue: example.validationValue,
        estimatedBias: example.estimatedBias,
        estimatedValue: example.estimatedValue,
        meanGap: example.meanGap,
        nPairs: example.nPairs,
        nWindows: example.nWindows,
        nWindowsOtherPick: example.nWindowsOtherPick,
        coefficients: example.coefficients,
        windowSizePoints: example.windowSizePoints,
        distancePoints: example.distancePoints,
    };
    return { runs, baselineRun: ids.indexOf(BASELINE), selectionBias };
};

/**
 * One evaluation in the block, step by step: scores, compared with the baseline model, the selection bias, and any
 * steps after. With `plots` (the earlier method) the fourth step adds the two plots its estimate is read off, and the
 * block's own caption about windows of split points is shown. Without, the table and the four numbers of the summary
 * are shown as they are, with the estimate from `estimateOf`.
 */
const evaluationSlide = ({ title, lede, example, nameOf, rowsShown, steps, note, plots = true }: {
    title: string; lede: string; example: Example; nameOf: (model: string) => string; rowsShown?: number; steps: ReactNode[]; note: string; plots?: boolean;
}): Slide => {
    const { runs, baselineRun, selectionBias } = evaluationOf(example, nameOf, rowsShown);
    if (!plots) {
        const estimate = estimateOf(example);
        const shown: SelectionBias = { ...selectionBias, estimatedBias: estimate.estimatedBias, estimatedValue: estimate.estimatedValue };
        const earlier = estimate.method === 'fitted' ? ' The bias is from an earlier method.' : '';
        return {
            title,
            part: 1,
            steps: steps.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={title} lede={lede} />
                    <p className="sb-step-text">{steps[step]}</p>
                    <div className="sb-block sb-block-summary">
                        <BenchmarkTable
                            key={step >= 1 ? 'compared' : 'scores'}
                            runs={runs}
                            metricIds={[METRIC]}
                            metrics={[metricInfo]}
                            reference={step >= 1 ? { name: BASELINE_NAME, runId: baselineRun } : undefined}
                            showVersion={false}
                            initialSorting={[{ id: `metric:${METRIC}`, desc: false }]}
                        />
                        <section className={`sb-summary${hide(step < 2)}`} aria-label="Selection bias" aria-hidden={step < 2 || undefined}>
                            <h3>Selection bias</h3>
                            <SelectionBiasSummary selectionBias={shown} formatValue={threeDigits} />
                        </section>
                    </div>
                    <p className="sb-note">{note}{earlier}</p>
                </>
            ),
        };
    }
    return {
        title,
        part: 1,
        steps: steps.length - 1,
        content: ({ step }) => (
            <>
                <Heading title={title} lede={lede} />
                <p className="sb-step-text">{steps[step]}</p>
                <div className={`sb-block${step >= 3 ? ' sb-block-charts' : ''}`}>
                    <BenchmarkSelectionBias
                        key={step >= 1 ? 'compared' : 'scores'}
                        runs={runs}
                        metricIds={[METRIC]}
                        metrics={[metricInfo]}
                        reference={step >= 1 ? { name: BASELINE_NAME, runId: baselineRun } : undefined}
                        showVersion={false}
                        initialSorting={[{ id: `metric:${METRIC}`, desc: false }]}
                        selectionBias={step >= 2 ? selectionBias : undefined}
                        charts={step >= 3 ? 'both' : 'none'}
                        chartHeight={260}
                    />
                </div>
                <p className="sb-note">The block from a coming version of the Modeling app. {note}</p>
            </>
        ),
    };
};

const EVALUATION_TITLE = 'Example: selection bias in the Modeling app';
const EVALUATION_STEPS = [
    <>Now a real evaluation: one row per model, scored on the same {EXAMPLE.splits} split points. Lower CRPS is better.</>,
    <>Compared with the baseline model: green is better, red is worse. The best is {percent(EXAMPLE.validationValue)} better.</>,
    <>New: how much of that lead is expected to be gone on new data, and what to expect instead. <strong>Report the expected number.</strong></>,
];
/** The third step in one line, for the slide without plots. */
const EVALUATION_NEW = <>New: how much of the lead is luck, and what to expect instead. <strong>Report the expected number.</strong></>;

export const selectionBiasEvaluation = evaluationSlide({
    title: EVALUATION_TITLE,
    lede: 'How it could look when you compare models. A coming version, not released yet.',
    example: EXAMPLE,
    nameOf: model => MODEL_NAMES[model] ?? model,
    steps: [EVALUATION_STEPS[0], EVALUATION_STEPS[1], EVALUATION_NEW],
    note: 'Numbers from the team’s research: monthly dengue cases per province in Thailand, 2017 and 2018.',
    plots: false,
});

/** The same evaluation as the earlier method showed it, with the two plots its estimate is read off. Kept, not shown. */
export const selectionBiasEvaluationWithPlots = evaluationSlide({
    title: `${EVALUATION_TITLE} (earlier method)`,
    lede: 'Evaluate → Benchmarks, one evaluation opened. The table and the selection bias, as one block.',
    example: EXAMPLE,
    nameOf: model => MODEL_NAMES[model] ?? model,
    steps: [...EVALUATION_STEPS, <>And, if you want them, the two plots the estimate is read off.</>],
    note: SOURCE_NOTE,
});

/** A shifted baseline model by how much higher or lower it makes every forecast, as in Session 2; other models by name. */
const shiftName = (logBias: Record<string, number | null>) => (model: string) => {
    const bias = logBias[model];
    if (bias === null || bias === undefined) return MODEL_NAMES[model] ?? model;
    const share = Math.round((Math.exp(bias) - 1) * 100);
    return `Baseline, ${Math.abs(share)}% ${share > 0 ? 'higher' : 'lower'}`;
};

export const selectionBiasShifts = evaluationSlide({
    title: 'The best Timestral model and 20 shifted baseline models',
    lede: 'The same months and the same baseline model. The shifted baseline models are from Session 2’s experiment.',
    example: SHIFTS_EXAMPLE,
    nameOf: shiftName(SHIFTS_EXAMPLE.logBias),
    rowsShown: 8,
    steps: [
        <>{SHIFTS_EXAMPLE.models} models: Timestral (malaria) and 20 baseline models that shift every forecast up or down. The best 8 are shown.</>,
        <>Timestral (malaria) is the best, {percent1(SHIFTS_EXAMPLE.validationValue)} better than the baseline model. Every shifted baseline model is worse than the baseline model.</>,
        <>Only {SHIFTS_EXAMPLE.nWindowsOtherPick} of {SHIFTS_EXAMPLE.nWindows} windows picked another model, so little of the lead is luck: expect {percent1(SHIFTS_EXAMPLE.estimatedValue)}.</>,
        <>The plots: a gap only for the shortest windows, and none for the whole evaluation.</>,
        <>What happened in 2019: Timestral (malaria) was {percent1(SHIFTS_EXAMPLE.nextYearValue)} better than the baseline model. That drop is not luck in the pick: it is a new year.</>,
    ],
    note: 'Numbers from the team’s research: monthly dengue cases per province in Thailand, 2017 and 2018.',
});

/** A configuration of seasonal shift persistence by its spread and shift; other models by name. */
const configName = (configs: Record<string, { spread: number; logBias: number } | null>) => (model: string) => {
    const config = configs[model];
    if (!config) return MODEL_NAMES[model] ?? model;
    const share = Math.round((Math.exp(config.logBias) - 1) * 100);
    const parts = [config.spread !== 1 && `spread ${config.spread}`, share !== 0 && `${Math.abs(share)}% ${share > 0 ? 'higher' : 'lower'}`].filter(Boolean);
    return `Baseline, ${parts.join(', ')}`;
};

const SHIFTS_ONLY_NAME = configName(SHIFTS_ONLY_EXAMPLE.configs);
const SHIFTS_ONLY_PICK = SHIFTS_ONLY_EXAMPLE.candidates[0];
/** The window size from which the gap stays within a point and a half of zero. */
const SHORT_WINDOW_END = settlesFrom(SHIFTS_ONLY_EXAMPLE.windowSizePoints, 0.015);
const SHIFTS_ONLY_YEARS = `${SHIFTS_ONLY_EXAMPLE.firstSplit.slice(0, 4)} and ${SHIFTS_ONLY_EXAMPLE.lastSplit.slice(0, 4)}`;
const SHIFTS_ONLY_SECOND = SHIFTS_ONLY_EXAMPLE.candidates[1];

export const selectionBiasShiftsOnly = evaluationSlide({
    title: '20 shifted baseline models',
    lede: `Only the shifted baseline models from Session 2’s experiment, evaluated on ${SHIFTS_ONLY_YEARS}: two years where one of them wins.`,
    example: SHIFTS_ONLY_EXAMPLE,
    nameOf: SHIFTS_ONLY_NAME,
    rowsShown: 8,
    steps: [
        <>{SHIFTS_ONLY_EXAMPLE.models} models: the baseline model with every forecast shifted up or down. The best 8 are shown.</>,
        <>The best is {SHIFTS_ONLY_NAME(SHIFTS_ONLY_PICK.model)}: {percent1(SHIFTS_ONLY_PICK.validationValue)} better than the baseline model, just ahead of {SHIFTS_ONLY_NAME(SHIFTS_ONLY_SECOND.model)} with {percent1(SHIFTS_ONLY_SECOND.validationValue)}.</>,
        <>{SHIFTS_ONLY_EXAMPLE.nWindowsOtherPick} of {SHIFTS_ONLY_EXAMPLE.nWindows} windows picked another model: the winner keeps changing. Its lead is luck: expect it to be {percent1(-SHIFTS_ONLY_EXAMPLE.estimatedValue)} worse than the baseline model on new data.</>,
        <>The plots: a gap of up to {Math.round(Math.max(...SHIFTS_ONLY_EXAMPLE.windowSizePoints.map(point => point.value)) * 100)} points for windows of a few months, and close to zero from about {SHORT_WINDOW_END} months.</>,
        <>What happened in {SHIFTS_ONLY_EXAMPLE.nextYear}: {SHIFTS_ONLY_NAME(SHIFTS_ONLY_PICK.model)} was <strong>{percent1(-SHIFTS_ONLY_EXAMPLE.nextYearValue)} worse</strong> than the baseline model.</>,
    ],
    note: `Numbers from the team’s research: monthly dengue cases per province in Thailand, ${SHIFTS_ONLY_YEARS}.`,
});

// 2 ---------------------------------------------------------------------------------------------------------------
const HOW_TITLE = 'How Chap estimates it';
const MONTHS = EXAMPLE.splits;
/** Per step: the validation window [from, to) and the later month that is scored, with what the step says. */
const HOW_STEPS: { window?: [number, number]; test?: number; text: string }[] = [
    { text: `${MONTHS} split points, one a month from January 2017 to December 2018: the points in time the evaluation forecasts from.` },
    { window: [2, 5], text: 'Pick the best model on a window of 3 months.' },
    { window: [2, 5], test: 9, text: 'On a later month, compare the pick with the model picked on all 24 months. The gap is how much worse the pick did there. If the window picked the same model, the gap is 0.' },
    { window: [6, 18], test: 20, text: 'Do the same with a window of 12 months, and another later month.' },
    { text: `Chap does this for every window and every later month: ${EXAMPLE.nPairs.toLocaleString('en')} pairs here. Here ${EXAMPLE.nWindowsOtherPick} of ${EXAMPLE.nWindows} windows picked another model. Then it looks at how the gap changes with the size of the window.` },
];

const SplitRow = ({ window, test }: { window?: [number, number]; test?: number }) => (
    <div className="sb-splits" role="img" aria-label="The split points of the evaluation, one per month">
        {Array.from({ length: MONTHS }, (_, index) => {
            const inWindow = window && index >= window[0] && index < window[1];
            const className = inWindow ? 'sb-split sb-split-window' : index === test ? 'sb-split sb-split-test' : 'sb-split';
            return <span key={index} className={className} />;
        })}
        <span className="sb-splits-start">Jan 2017</span>
        <span className="sb-splits-end">Dec 2018</span>
    </div>
);

export const selectionBiasHow: Slide = {
    title: HOW_TITLE,
    part: 1,
    steps: HOW_STEPS.length - 1,
    content: ({ step }) => {
        const shown = HOW_STEPS[step];
        return (
            <>
                <Heading title={HOW_TITLE} lede="It uses the evaluation’s own split points, as if the model had been picked earlier." />
                <SplitRow window={shown.window} test={shown.test} />
                <p className="sb-legend">
                    <span><i className="sb-key sb-split-window" />window the model is picked on</span>
                    <span><i className="sb-key sb-split-test" />later month the pick is scored on</span>
                </p>
                <p className="sb-how-text">{shown.text}</p>
            </>
        );
    },
};

// 3 ---------------------------------------------------------------------------------------------------------------
const CHART_TITLE = 'The longer the window, the smaller the gap';
const { inverseSqrtK } = EXAMPLE.coefficients;
const fitted = (k: number) => inverseSqrtK / Math.sqrt(k);

const WindowSizeChart = ({ step }: { step: number }) => {
    const width = 1000;
    const height = 380;
    const box = { left: 80, right: 24, top: 16, bottom: 70 };
    const maxY = 0.1;
    const minY = -0.06;
    const plotWidth = width - box.left - box.right;
    const plotHeight = height - box.top - box.bottom;
    const xOf = (k: number) => box.left + ((k - 1) / (MONTHS - 1)) * plotWidth;
    const yOf = (value: number) => box.top + plotHeight - ((Math.max(minY, Math.min(value, maxY)) - minY) / (maxY - minY)) * plotHeight;
    const maxPairs = Math.max(...EXAMPLE.windowSizePoints.map(point => point.nPairs));
    const line = Array.from({ length: 93 }, (_, index) => 1 + index / 4).map(k => `${xOf(k)},${yOf(fitted(k))}`).join(' ');
    const diamond = { x: xOf(MONTHS), y: yOf(fitted(MONTHS)) };
    return (
        <svg className="sb-chart" viewBox={`0 0 ${width} ${height}`} role="img"
            aria-label={`The gap of the pick against the number of months in the window: about ${points(fitted(1))} for one month, ${points(fitted(MONTHS))} for all ${MONTHS}.`}>
            {[-0.06, -0.04, -0.02, 0, 0.02, 0.04, 0.06, 0.08, 0.1].map(value => (
                <g key={value}>
                    <line x1={box.left} x2={width - box.right} y1={yOf(value)} y2={yOf(value)} className={value === 0 ? 'sb-grid sb-zero' : 'sb-grid'} />
                    <text x={box.left - 10} y={yOf(value) + 7} className="sb-tick" textAnchor="end">{Math.round(value * 100)}</text>
                </g>
            ))}
            {[1, 6, 12, 18, 24].map(k => (
                <text key={k} x={xOf(k)} y={height - box.bottom + 30} className="sb-tick" textAnchor="middle">{k}</text>
            ))}
            <text x={box.left + plotWidth / 2} y={height - 6} className="sb-axis" textAnchor="middle">Months in the window the model is picked on</text>
            {EXAMPLE.windowSizePoints.map(point => (
                <circle key={point.x} cx={xOf(point.x)} cy={yOf(point.value)} r={5 + 9 * Math.sqrt(point.nPairs / maxPairs)} className="sb-point" />
            ))}
            <polyline points={line} className={`sb-line${hide(step < 1)}`} />
            <path d={`M${diamond.x},${diamond.y - 13} L${diamond.x + 13},${diamond.y} L${diamond.x},${diamond.y + 13} L${diamond.x - 13},${diamond.y} Z`} className={`sb-diamond${hide(step < 2)}`} />
        </svg>
    );
};

export const selectionBiasWindowSize: Slide = {
    title: CHART_TITLE,
    part: 1,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={CHART_TITLE} lede="How much worse the window’s pick did on a later month than the model picked on all 24 months, in percentage points, by the number of months in the window." />
            <WindowSizeChart step={step} />
            <p className="sb-chart-says">
                Each dot is the gap Chap measured for windows of that size.{' '}
                <span className={hide(step < 1)} aria-hidden={step < 1 || undefined}>The dots jump around; the line is the trend Chap fits to them. </span>
                <span className={hide(step < 2)} aria-hidden={step < 2 || undefined}>
                    For all {MONTHS} months there is nothing left to test on, so Chap reads the trend there instead, at the red diamond:{' '}
                    <strong>{(EXAMPLE.estimatedBias * 100).toFixed(2)} percentage points</strong>.
                </span>
            </p>
            <p className="sb-note">{SOURCE_NOTE} Larger dots: more pairs. Points below 0: the pick did better on the later month.</p>
        </>
    ),
};

// 4 ---------------------------------------------------------------------------------------------------------------
const WHERE_TITLE = 'How to get the estimate for your evaluation';
const WHERE_ITEMS = [
    <><strong>Make the evaluation.</strong> Evaluate → Benchmarks → New benchmark (the app calls an evaluation a benchmark). Pick your dataset.</>,
    <><strong>Set Number of splits to 24 or more.</strong> For monthly data, that is two years. With fewer than 12 Chap gives no estimate, and when the evaluation forecasts 3 periods ahead it needs about 18 to 24.</>,
    <><strong>Run two or more models in it.</strong> Add more later with Add models. Baseline models do not count.</>,
    <><strong>Open the evaluation.</strong> The baseline model runs by itself if it has not run yet. Wait until it has finished.</>,
    <><strong>Scroll to the Selection bias card</strong> under the table. If something is missing, the card says what.</>,
];

export const selectionBiasWhere: Slide = {
    title: WHERE_TITLE,
    part: 1,
    steps: WHERE_ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={WHERE_TITLE} lede="In a coming version of Chap and the Modeling app. The change is being reviewed now." />
            <Points items={WHERE_ITEMS} step={step} />
        </>
    ),
};

// 5 ---------------------------------------------------------------------------------------------------------------
const ROUGH_TITLE = 'How rough the estimate is';
// The first two are what chap-core#939 reports from its tests on made-up scores: the spread of one estimate (35% to 45%
// of the true bias), and a bit more than half of the bias found when good and bad stretches are longer than a block.
const ROUGH_ITEMS = [
    <><strong>One estimate is rough.</strong> It uses only the evaluation’s own split points. In tests on made-up scores it was often off by a third or more of the bias it should find.</>,
    <><strong>It can be too low.</strong> When models do well or badly for many months in a row, the tests found little more than half of the bias.</>,
    <><strong>It corrects for luck in the pick, not for a new year.</strong> The next year can still be better or worse for every model. In Thailand, Chap expected {percent(estimateOf(EXAMPLE).estimatedValue)} and 2019 gave {percent(EXAMPLE.nextYearValue)}.</>,
];

export const selectionBiasRough: Slide = {
    title: ROUGH_TITLE,
    part: 1,
    steps: ROUGH_ITEMS.length,
    content: ({ step }) => (
        <>
            <Heading title={ROUGH_TITLE} />
            <Points items={ROUGH_ITEMS} step={step} />
            <div className={`sb-callout${hide(step < ROUGH_ITEMS.length)}`} aria-hidden={step < ROUGH_ITEMS.length || undefined}>
                <Callout>Report the expected score on new data, not the score on the evaluation.</Callout>
            </div>
        </>
    ),
};

export const selectionBiasSlides: Slide[] = [selectionBiasEvaluation, selectionBiasWhere, selectionBiasRough];
