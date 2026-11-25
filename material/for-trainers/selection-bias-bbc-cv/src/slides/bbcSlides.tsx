import './bbcSlides.css';
import { useMemo, useState, type ReactNode } from 'react';
import { Heading, Note, Points, type Slide } from '@learning-material/deck';
import { ALL, averages, best, BLOCK, estimate, LONG_RUN, MANY_TABLES, MODELS, oneDraw, rng, SCORES, SPLITS } from '../bbc';
import { GridKey, one, ScoreGrid } from './ScoreGrid';

// BBC-CV explained on one made-up evaluation: the table of scores, one draw, many draws, and what the method does and
// does not say. Every number in the slide texts is computed from the table in ../bbc.ts.

const FULL = averages(SCORES, ALL);
const WINNER = best(FULL);
const NAME = `Model ${MODELS[WINNER]}`;
const BLOCKS = SPLITS / BLOCK;
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');

const Steps = ({ items, step }: { items: ReactNode[]; step: number }) => (
    <ul className="bbc-points">
        {items.map((item, index) => (
            <li key={index} className={index <= step ? undefined : 'reveal-hidden'} aria-hidden={index > step || undefined}>{item}</li>
        ))}
    </ul>
);

const TABLE_TITLE = 'An evaluation is a table of scores';
export const scoreTable: Slide = {
    title: TABLE_TITLE,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={TABLE_TITLE} />
            <ScoreGrid
                scores={SCORES}
                columns={[
                    { label: `Average, all ${SPLITS} months`, tone: 'all', values: FULL, pick: WINNER, hidden: step < 1 },
                    { label: 'In the long run', tone: 'known', values: LONG_RUN, hidden: step < 2 },
                ]}
            />
            <GridKey draw={false} />
            <Steps
                step={step}
                items={[
                    <>Each square is one finished result of the evaluation: a model was trained on the data up to that split point, and the score says how much better than the baseline model it forecast the months after. <strong>Here the scores are made up.</strong></>,
                    <>The evaluation picks the model with the best average: <strong>{NAME}, {one(FULL[WINNER])}% better than the baseline model.</strong></>,
                    <>Because the scores are made up, we know what each model scores in the long run. {NAME} looks <strong>{one(FULL[WINNER] - LONG_RUN[WINNER])} points</strong> better than it is. A real evaluation cannot see that.</>,
                ]}
            />
        </>
    ),
};

const DRAW_TITLE = 'Draw months at random, and pick again';
const OneDraw = ({ step }: { step: number }) => {
    const [seed, setSeed] = useState(4);
    const draw = useMemo(() => oneDraw(SCORES, rng(seed)), [seed]);
    const picked = `Model ${MODELS[draw.pick]}`;
    return (
        <>
            <Heading title={DRAW_TITLE} lede="No model is trained again. Everything here is done with the scores the evaluation already made." />
            <ScoreGrid
                scores={SCORES}
                counts={draw.counts}
                focus={step < 1 ? 'all' : step < 2 ? 'drawn' : 'left'}
                pick={draw.pick}
                columns={[
                    { label: 'Drawn months', tone: 'drawn', values: draw.drawn, pick: draw.pick, hidden: step < 1 },
                    { label: 'Left-out months', tone: 'left', values: MODELS.map((_, model) => (model === draw.pick ? draw.leftOut : undefined)), pick: draw.pick, hidden: step < 2 },
                ]}
            />
            <div className="bbc-row">
                <button type="button" className="bbc-button" onClick={() => setSeed(value => value + 1)}>Draw again</button>
                <GridKey draw />
            </div>
            <Steps
                step={step}
                items={[
                    <>Draw {BLOCKS} blocks of {BLOCK} months in a row, at random. Blocks can overlap, so the bottom row counts how many times each month was drawn. Here {draw.leftOutCount} months were drawn 0 times: they are <strong>left out</strong>.</>,
                    <>Pick the best model on the drawn months. A month drawn twice counts twice. Here: <strong>{picked}</strong>, average {one(draw.drawn[draw.pick])}.</>,
                    <>Read {picked}’s score on the left-out months: <strong>{one(draw.leftOut)}</strong>. It was not picked on them, so there it has no luck from being picked.</>,
                ]}
            />
        </>
    );
};
export const oneDrawSlide: Slide = { title: DRAW_TITLE, steps: 2, content: ({ step }) => <OneDraw step={step} /> };

const MANY_TITLE = 'Repeat the draw many times';
const DRAWS = 1000;
const LOW = -15;
const HIGH = 40;
const BINS = 22;
const ManyDraws = ({ step }: { step: number }) => {
    const [seed, setSeed] = useState(11);
    const result = useMemo(() => estimate(SCORES, DRAWS, rng(seed)), [seed]);
    const width = 1000;
    const height = 230;
    const base = height - 34;
    const x = (value: number) => 10 + ((Math.max(LOW, Math.min(HIGH, value)) - LOW) / (HIGH - LOW)) * (width - 20);
    const bins = new Array<number>(BINS).fill(0);
    for (const value of result.values) bins[Math.min(BINS - 1, Math.max(0, Math.floor(((value - LOW) / (HIGH - LOW)) * BINS)))]++;
    const tallest = Math.max(...bins);
    const line = (value: number, name: string, hidden: boolean) => (
        <line className={`bbc-line-${name}${hide(hidden)}`} x1={x(value)} x2={x(value)} y1={6} y2={base} />
    );
    return (
        <>
            <Heading title={MANY_TITLE} />
            <svg className="bbc-bars" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`The left-out score of ${DRAWS} draws, with their average at ${one(result.mean)}`}>
                {bins.map((count, bin) => {
                    const left = x(LOW + (bin * (HIGH - LOW)) / BINS);
                    const right = x(LOW + ((bin + 1) * (HIGH - LOW)) / BINS);
                    const tall = (count / tallest) * (base - 10);
                    return <rect key={bin} x={left + 1.5} y={base - tall} width={right - left - 3} height={tall} rx={2} />;
                })}
                <line className="bbc-axis" x1={10} x2={width - 10} y1={base} y2={base} />
                {[-10, 0, 10, 20, 30].map(tick => (
                    <text key={tick} x={x(tick)} y={height - 8} textAnchor="middle">{tick}</text>
                ))}
                {line(result.mean, 'estimate', false)}
                {line(FULL[WINNER], 'evaluation', step < 1)}
                {line(LONG_RUN[WINNER], 'known', step < 2)}
            </svg>
            <div className="bbc-row">
                <button type="button" className="bbc-button" onClick={() => setSeed(value => value + 1)}>Run {DRAWS.toLocaleString('en')} new draws</button>
                <p className="bbc-key">
                    <span><i className="bbc-key-left" />left-out score of one draw</span>
                    <span><i className="bbc-key-line bbc-line-estimate" />their average</span>
                    <span className={hide(step < 1).trim()}><i className="bbc-key-line bbc-line-evaluation" />score in the evaluation</span>
                    <span className={hide(step < 2).trim()}><i className="bbc-key-line bbc-line-known" />{NAME} in the long run</span>
                </p>
            </div>
            <Steps
                step={step}
                items={[
                    <>Each draw gives one left-out score. Their average, <strong>{one(result.mean)}</strong>, is what a model picked this way can be expected to score on months it was not picked on. That is the BBC-CV estimate.</>,
                    <>The evaluation said {one(FULL[WINNER])}. The difference, <strong>{one(FULL[WINNER] - result.mean)} points</strong>, is the estimated selection bias.</>,
                    <>In the long run {NAME} scores {LONG_RUN[WINNER]}. The estimate takes away part of the optimism, not all of it. With {SPLITS} months the draws spread widely: 95% of them fall between {one(result.low)} and {one(result.high)}.</>,
                ]}
            />
        </>
    );
};
export const manyDrawsSlide: Slide = { title: MANY_TITLE, steps: 2, content: ({ step }) => <ManyDraws step={step} /> };

const TIME_TITLE = 'The left-out months can be anywhere in time';
const TIME = [
    <>A model’s score changes over time for reasons that have nothing to do with picking: some months are easier to forecast, and later split points have more data to train on.</>,
    <>If the test months always come after the months used for picking, that change is mixed into the answer.</>,
    <>Here the left-out months lie among the drawn ones, over the whole period. Easier and harder months land on both sides.</>,
    <>This is allowed because every score is already a forecast of months the model had not seen. Picking on a month trains nothing on it.</>,
];
export const anywhereInTime: Slide = {
    title: TIME_TITLE,
    steps: TIME.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={TIME_TITLE} />
            <Points items={TIME} step={step} />
        </>
    ),
};

const COMPARE_TITLE = 'Compared with what Chap does today';
const COMPARE = [
    ['What is measured', 'The model picked on all split points against the model picked on a window, both on later split points', 'The picked model’s own score on months it was not picked on'],
    ['Months to test on', 'Only split points after the window', 'Any months not drawn, over the whole period'],
    ['Months to pick on', 'Every window size from 1 up, then a curve read off at the full size', 'About as many as the evaluation has, so no curve is needed'],
    ['Uncertainty', 'One number', 'A number and an interval'],
];
export const comparedWithToday: Slide = {
    title: COMPARE_TITLE,
    steps: COMPARE.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={COMPARE_TITLE} />
            <table className="bbc-compare">
                <thead>
                    <tr><th /><th>Today</th><th>BBC-CV</th></tr>
                </thead>
                <tbody>
                    {COMPARE.map(([what, today, bbc], row) => (
                        <tr key={what} className={row <= step ? undefined : 'reveal-hidden'} aria-hidden={row > step || undefined}>
                            <th>{what}</th><td>{today}</td><td>{bbc}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    ),
};

const LIMITS_TITLE = 'What it does not tell us';
const LIMITS = [
    <>On {MANY_TABLES.tables} made-up tables like this one, the estimated selection bias averaged {MANY_TABLES.estimated} points, and what it should find averaged {MANY_TABLES.actual}. <strong>On one table it can be well off.</strong></>,
    <><strong>{SPLITS} split points is little.</strong> With blocks of {BLOCK} months there are only {BLOCKS} blocks to draw from.</>,
    <><strong>It cannot see a future that differs from the past.</strong> If next year’s outbreaks behave differently, no method that uses only these months will show it.</>,
    <><strong>It has not been tried on Chap data.</strong> The block length is a choice, and it changes the answer.</>,
];
export const limits: Slide = {
    title: LIMITS_TITLE,
    steps: LIMITS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={LIMITS_TITLE} />
            <Points items={LIMITS} step={step} />
            <Note>Source: Tsamardinos, Greasidou and Borboudakis (2018), Bootstrapping the out-of-sample predictions for efficient and accurate cross-validation, Machine Learning 107.</Note>
        </>
    ),
};
