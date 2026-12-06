import './evaluationToday.css';
import type { ReactNode } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { EXAMPLE } from './selectionBias.data';

// Four slides on one drawing, a backtest with one row per split point and time along the x-axis:
//   1. How an evaluation picks a model today.
//   2. Would we have picked the same model with less data? Chap picks again on a window of split points.
//   3. The two picks compared on the split points after the window: the gap.
//   4. Every window of every size, and what the gaps are used for.
// They lead up to 'The longer the window, the smaller the gap' (selectionBias.tsx), which shows the gaps.
//
// Checked against chap-core's selection_bias_service.py on master after chap-core#931 and #937 (both merged on
// 2026-11-25):
//   - a split point is the last period a run had data for (`origin_periods`); its forecast at horizon distance h is
//     for h periods later, so with split points one period apart the forecasts of neighbouring rows overlap;
//   - every horizon distance of the evaluation is scored (#937; before it, only the first), so the model picked on
//     all split points and its score are the ones the evaluation's table shows;
//   - every window of consecutive split points [a, b) picks its best model;
//   - because of the overlap, the first (largest - smallest horizon distance) split points after a window are left
//     out (`gapSplits`), and the pick is compared with the model picked on all n split points on every split point
//     after those. With 3 periods ahead, 2 are left out, so the windows have 1 to n - 3 split points;
//   - the gap is the final model's value on a test split point minus the pick's, so it is 0 when the window picks
//     the final model.
// The drawing has no scores in it. The months are those of the evaluation the next slides show; that evaluation
// forecasts one month ahead, so it has no split points left out and more windows (276) than the drawing.

const SPLITS = EXAMPLE.splitPeriods; // '2017-01' … '2018-12': the last month with data at each split point
const N = SPLITS.length;
/** Months each row forecasts in the drawing. Chap's evaluations can forecast more or fewer. */
const AHEAD = 3;
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
/** Split points after the evaluation's last one, drawn in grey: months that have not happened yet. */
const NOT_YET = 4;
/** Every month on the x-axis: the split points' months, the months the last rows forecast, and those not yet here. */
const monthsOf = (splits: string[]) => Array.from({ length: splits.length + AHEAD + NOT_YET }, (_, index) => {
    const [year, month] = splits[0].split('-').map(Number);
    const at = month - 1 + index;
    return { year: year + Math.floor(at / 12), letter: MONTH_LETTERS[at % 12] };
});
/** Split points left out between a window and its first test, so the two share no forecast month. */
const LEFT_OUT = AHEAD - 1;
/** The longest window: there must be a test after it and after the split points left out. */
const LONGEST = N - 1 - LEFT_OUT;
/** Windows of consecutive split points, and the pairs of a window and a test split point. */
const WINDOWS = ((LONGEST + 1) * LONGEST) / 2;
const PAIRS = Array.from({ length: LONGEST }, (_, index) => index + 1).reduce((sum, b) => sum + b * (LONGEST + 1 - b), 0);

/** `count` shows only the last split points, in taller rows: a larger drawing for the slide that only explains the rows. */
const SplitChart = ({ window, tests, notYet, count = N }: { window?: [number, number]; tests?: boolean; notYet?: boolean; count?: number }) => {
    const splits = SPLITS.slice(-count);
    const n = splits.length;
    const months = monthsOf(splits);
    const width = 1100;
    const row = n < N ? 11 : 8;
    const gap = n < N ? 3 : 2;
    const box = { left: 110, right: 8, top: 4, bottom: 52 };
    const height = box.top + (n + NOT_YET) * (row + gap) + box.bottom;
    const column = (width - box.left - box.right) / months.length;
    const xOf = (month: number) => box.left + month * column;
    const yOf = (index: number) => box.top + index * (row + gap);
    const axisY = yOf(n + NOT_YET) + 4;
    const years = [...new Set(months.map(month => month.year))];
    return (
        <svg className="eval-today-chart" viewBox={`0 0 ${width} ${height}`} role="img"
            aria-label={i18n.t('{{splits}} split points from {{first}} to {{last}}, one per row: the data the model is trained on, and the {{ahead}} months it forecasts', { splits: n, first: splits[0], last: splits.at(-1) ?? '', ahead: AHEAD })}>
            {splits.map((period, index) => {
                const inWindow = window !== undefined && index >= window[0] && index < window[1];
                const leftOut = window !== undefined && Boolean(tests) && index >= window[1] && index < window[1] + LEFT_OUT;
                const isTest = window !== undefined && Boolean(tests) && index >= window[1] + LEFT_OUT;
                const used = inWindow ? ' eval-today-window' : isTest ? ' eval-today-test' : leftOut ? ' eval-today-left-out' : '';
                return (
                    <g key={period} className={window !== undefined && !inWindow && !isTest && !leftOut ? 'eval-today-dim' : undefined}>
                        {/* Trained on the data up to and including the split point's month. */}
                        <rect x={0} y={yOf(index)} width={xOf(index + 1) - 2} height={row} rx={2} className="eval-today-train" />
                        {Array.from({ length: AHEAD }, (_, ahead) => (
                            <rect key={ahead} x={xOf(index + 1 + ahead)} y={yOf(index)} width={column - 3} height={row} rx={2}
                                className={`eval-today-forecast${used}`} />
                        ))}
                    </g>
                );
            })}
            {/* The rows we would like to test the pick on: always there, so the drawing keeps its size. */}
            <g className={notYet ? undefined : 'reveal-hidden'}>
                {Array.from({ length: NOT_YET }, (_, extra) => n + extra).map(index => (
                    <g key={index}>
                        <rect x={0.75} y={yOf(index) + 0.75} width={xOf(index + 1) - 3.5} height={row - 1.5} rx={2} className="eval-today-not-yet" />
                        {Array.from({ length: AHEAD }, (_, ahead) => (
                            <rect key={ahead} x={xOf(index + 1 + ahead) + 0.75} y={yOf(index) + 0.75} width={column - 4.5} height={row - 1.5} rx={2} className="eval-today-not-yet eval-today-not-yet-forecast" />
                        ))}
                    </g>
                ))}
            </g>
            {months.map((month, index) => (
                <text key={index} x={xOf(index) + column / 2} y={axisY + 16} className="eval-today-tick" textAnchor="middle">{month.letter}</text>
            ))}
            {years.map(year => {
                const first = months.findIndex(month => month.year === year);
                const count = months.filter(month => month.year === year).length;
                return (
                    <g key={year}>
                        <line x1={xOf(first) + 4} x2={xOf(first + count) - 6} y1={axisY + 24} y2={axisY + 24} className="eval-today-yearline" />
                        <text x={xOf(first) + (count * column) / 2} y={axisY + 44} className="eval-today-year" textAnchor="middle">{year}</text>
                    </g>
                );
            })}
            <text x={4} y={axisY + 16} className="eval-today-tick">{i18n.t('← earlier data')}</text>
        </svg>
    );
};

/** A step of one of the slides: what is highlighted in the drawing, and the point it adds to the list under it. */
interface Step {
    window?: [number, number];
    tests?: boolean;
    /** Show the split points after the evaluation, which have not happened yet. */
    notYet?: boolean;
    /** Called when the slide is drawn, so the text is in the language shown. */
    text: () => ReactNode;
}

/** The points stay on the slide as they come, one under the other, so the whole slide can be read at the end. */
const splitSlide = (title: string, steps: Step[], count?: number): Slide => ({
    title,
    part: 1,
    steps: steps.length - 1,
    content: ({ step }) => {
        const { window, tests, notYet } = steps[Math.min(step, steps.length - 1)];
        return (
            <>
                <Heading title={i18n.t(title)} />
                <SplitChart window={window} tests={tests} notYet={notYet} count={count} />
                <p className="eval-today-legend">
                    <span><i className="eval-today-key" style={{ background: '#c4dcf2' }} />{i18n.t('data the model is trained on')}</span>
                    <span><i className="eval-today-key" style={{ background: '#5d84c4' }} />{i18n.t('months it forecasts, and is scored on')}</span>
                    {window && <span><i className="eval-today-key" style={{ background: 'var(--accent)' }} />{i18n.t('the window')}</span>}
                    {window && tests && <span><i className="eval-today-key" style={{ background: '#9aa3b2' }} />{i18n.t('left out')}</span>}
                    {window && tests && <span><i className="eval-today-key" style={{ background: 'var(--observed)' }} />{i18n.t('tests')}</span>}
                    {notYet && <span><i className="eval-today-key eval-today-key-not-yet" />{i18n.t('months that have not happened yet')}</span>}
                </p>
                <ul className="eval-today-points">
                    {steps.map((item, index) => (
                        <li key={index} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>{item.text()}</li>
                    ))}
                </ul>
            </>
        );
    },
});

/** The example window on slides 2 to 4, and two more for 'every window of every size'. */
const EXAMPLE_WINDOW: [number, number] = [2, 5];
const LONG_WINDOW: [number, number] = [6, 18];
const SHORT_WINDOW: [number, number] = [10, 11];

/** Split points drawn on the first slide: the evaluation's last year, so the rows are large enough to read. */
const SHOWN = 12;

export const evaluationToday = splitSlide(N_('How an evaluation picks a model today'), [
    { text: () => rich(i18n.t('<strong>Each row is one split point.</strong> The model is trained on the data up to it and forecasts the next {{ahead}} months. Rows are one month apart, so the forecasts overlap.', { ahead: AHEAD })) },
    { text: () => rich(i18n.t('<strong>Every model gets a score for each forecast, and the model with the best average over all {{rows}} rows is picked.</strong> It may be the best model. It may also have been lucky on these months.', { rows: SHOWN })) },
    { notYet: true, text: () => rich(i18n.t('<strong>What we would like: test the model we picked on the months after these,</strong> to see how much of its lead is left. But they have not happened yet.')) },
], SHOWN);

export const samePickWithLessData = splitSlide(N_('Would we have picked the same model with less data?'), [
    { notYet: true, text: () => rich(i18n.t('<strong>We cannot test on months that have not happened.</strong> So Chap moves the same situation back in time.')) },
    { window: EXAMPLE_WINDOW, text: () => rich(i18n.t('<strong>It picks the model again on only some split points in a row,</strong> for example these 3, as if they were all we had. We call them a window.')) },
    { window: EXAMPLE_WINDOW, text: () => rich(i18n.t('<strong>A model that is clearly better than the others wins on almost any window.</strong> A model whose lead is small, or partly luck, wins on some and loses on others.')) },
]);

export const picksOnLaterSplitPoints = splitSlide(N_('The two picks on later split points'), [
    { window: EXAMPLE_WINDOW, tests: true, text: () => rich(i18n.t('<strong>The split points after the window are a future we do have,</strong> so they can work as tests. The first {{leftOut}} are left out: they share months with the window.', { leftOut: LEFT_OUT })) },
    { window: EXAMPLE_WINDOW, tests: true, text: () => rich(i18n.t('<strong>On each test, Chap compares the model picked on all {{splits}} with the window’s pick.</strong> The difference in score is the gap.', { splits: N })) },
    { window: EXAMPLE_WINDOW, tests: true, text: () => rich(i18n.t('<strong>The same model: the gap is 0.</strong> Different models: the gap shows how much of the lead may be luck.')) },
]);

export const everyWindow = splitSlide(N_('Every window of every size'), [
    { window: LONG_WINDOW, tests: true, text: () => rich(i18n.t('<strong>3 split points was only an example.</strong> Chap does this for every window, from 1 split point to {{longest}} in a row: here {{windows}} windows, and {{pairs}} pairs of a window and a test.', { longest: LONGEST, windows: WINDOWS, pairs: PAIRS.toLocaleString('en') })) },
    { window: SHORT_WINDOW, tests: true, text: () => rich(i18n.t('<strong>A short window picks another model more often, so its gap is larger.</strong> A long window seldom does.')) },
    { notYet: true, text: () => rich(i18n.t('<strong>For all {{splits}} split points the gap cannot be measured:</strong> the months to test on have not happened. Chap reads it off the trend from the shorter windows.', { splits: N })) },
]);
