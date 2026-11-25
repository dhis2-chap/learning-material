import './bbcSlides.css';
import { useMemo, type ReactNode } from 'react';
import { createSharedState, Heading, Note, Points, type Slide } from '@learning-material/deck';
import { ALL, averages, best, BLOCK, estimate, LONG_RUN, MANY_TABLES, MODELS, oneDraw, rng, SCORES, SHARED_TABLES, SPLITS } from '../bbc';
import { GridKey, one, ScoreGrid } from './ScoreGrid';

// BBC-CV explained on one made-up evaluation: the table of scores, one draw (first which months, then the pick), many
// draws, what the estimate is about and why it is cautious, and what the method does and does not say. Every number in
// the slide texts is computed from the table in ../bbc.ts. The draw and the 1,000 draws are shared between the slides
// that show them, so "Draw again" on one slide is the same draw on the next.

const FULL = averages(SCORES, ALL);
const WINNER = best(FULL);
const NAME = `Model ${MODELS[WINNER]}`;
const BLOCKS = SPLITS / BLOCK;
const DRAWS = 1000;
/** How many different months a draw holds on average: each month misses all the blocks with chance (1 - BLOCK / SPLITS) ^ BLOCKS. */
const DISTINCT = Math.round(SPLITS * (1 - (1 - BLOCK / SPLITS) ** BLOCKS));
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');
const count = (value: number) => value.toLocaleString('en');

// The first draw picks another model than the evaluation does, so the slides show that case without a click.
const useDrawSeed = createSharedState({ seed: 24 });
const useRunSeed = createSharedState({ seed: 11 });
const useDraw = () => {
    const [{ seed }, update] = useDrawSeed();
    return [useMemo(() => oneDraw(SCORES, rng(seed)), [seed]), () => update({ seed: seed + 1 })] as const;
};
const useRuns = () => {
    const [{ seed }, update] = useRunSeed();
    return [useMemo(() => estimate(SCORES, DRAWS, rng(seed)), [seed]), () => update({ seed: seed + 1 })] as const;
};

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

const DRAW_TITLE = 'Draw months at random';
const WhichMonths = ({ step }: { step: number }) => {
    const [draw, again] = useDraw();
    return (
        <>
            <Heading title={DRAW_TITLE} lede="No model is trained again. Everything from here on uses the scores the evaluation already made." />
            <ScoreGrid
                scores={SCORES}
                counts={draw.counts}
                columns={[
                    { label: 'Drawn months', tone: 'drawn', values: draw.drawn, hidden: true },
                    { label: 'Left-out months', tone: 'left', values: [], hidden: true },
                ]}
            />
            <div className="bbc-row">
                <button type="button" className="bbc-button" onClick={again}>Draw again</button>
                <GridKey draw />
            </div>
            <Steps
                step={step}
                items={[
                    <>Draw {BLOCKS} blocks of {BLOCK} months in a row, at random. A block only keeps neighbouring months together: nothing is trained or split inside it.</>,
                    <>Blocks can overlap, and a block that passes December 2018 continues in January 2017. The bottom row counts how many times each month was drawn.</>,
                    <>Here {draw.leftOutCount} months were drawn 0 times. They are <strong>left out</strong>, and become the test.</>,
                ]}
            />
        </>
    );
};
export const whichMonths: Slide = { title: DRAW_TITLE, steps: 2, content: ({ step }) => <WhichMonths step={step} /> };

const PICK_TITLE = 'Pick again on the drawn months';
const PickAgain = ({ step }: { step: number }) => {
    const [draw, again] = useDraw();
    const picked = `Model ${MODELS[draw.pick]}`;
    return (
        <>
            <Heading title={PICK_TITLE} />
            <ScoreGrid
                scores={SCORES}
                counts={draw.counts}
                focus={step < 1 ? 'drawn' : 'left'}
                pick={draw.pick}
                columns={[
                    { label: 'Drawn months', tone: 'drawn', values: draw.drawn, pick: draw.pick },
                    { label: 'Left-out months', tone: 'left', values: MODELS.map((_, model) => (model === draw.pick ? draw.leftOut : undefined)), pick: draw.pick, hidden: step < 1 },
                ]}
            />
            <div className="bbc-row">
                <button type="button" className="bbc-button" onClick={again}>Draw again</button>
                <GridKey draw />
            </div>
            <Steps
                step={step}
                items={[
                    <>Pick the best model on the drawn months only. A month drawn twice counts twice. Here: <strong>{picked}</strong>, with an average of {one(draw.drawn[draw.pick])}.</>,
                    <>Read {picked}’s score on the left-out months: <strong>{one(draw.leftOut)}</strong>. This pick never saw them, so there it has no luck from being picked.</>,
                    draw.pick === WINNER
                        ? <>This draw picked the same model as the evaluation. Other draws pick another model, and then <strong>that model’s</strong> left-out score is read.</>
                        : <>This draw picked another model than the evaluation’s {NAME}. Then <strong>{picked}’s</strong> left-out score is read, not {NAME}’s: {NAME} was picked on all {SPLITS} months, the left-out ones too.</>,
                ]}
            />
        </>
    );
};
export const pickAgain: Slide = { title: PICK_TITLE, steps: 2, content: ({ step }) => <PickAgain step={step} /> };

const MANY_TITLE = 'Repeat the draw many times';
const LOW = -15;
const HIGH = 40;
const BINS = 22;
const ManyDraws = ({ step }: { step: number }) => {
    const [result, again] = useRuns();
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
            <svg className="bbc-bars" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`The left-out score of ${count(DRAWS)} draws, with their average at ${one(result.mean)}`}>
                {bins.map((draws, bin) => {
                    const left = x(LOW + (bin * (HIGH - LOW)) / BINS);
                    const right = x(LOW + ((bin + 1) * (HIGH - LOW)) / BINS);
                    const tall = (draws / tallest) * (base - 10);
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
                <button type="button" className="bbc-button" onClick={again}>Run {count(DRAWS)} new draws</button>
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
                    <>Each draw gives one number: the left-out score of the model that draw picked. The estimate is simply the average of the {count(DRAWS)} numbers: <strong>{one(result.mean)}</strong>. Nothing is fitted.</>,
                    <>The evaluation said {one(FULL[WINNER])}. The difference, <strong>{one(FULL[WINNER] - result.mean)} points</strong>, is the estimated selection bias.</>,
                    <>In the long run {NAME} scores {LONG_RUN[WINNER]}, so the estimate takes away part of the optimism, not all of it. One draw says little: the draws spread from about {Math.round(result.low)} to {Math.round(result.high)}. Only their average is used.</>,
                ]}
            />
        </>
    );
};
export const manyDrawsSlide: Slide = { title: MANY_TITLE, steps: 2, content: ({ step }) => <ManyDraws step={step} /> };

const WINS_TITLE = 'The draws do not always pick the same model';
const WhoWins = ({ step }: { step: number }) => {
    const [result] = useRuns();
    const most = Math.max(...result.picks);
    const others = DRAWS - result.picks[WINNER];
    return (
        <>
            <Heading title={WINS_TITLE} />
            <table className="bbc-wins" aria-label={`How many of the ${count(DRAWS)} draws picked each model`}>
                <tbody>
                    {MODELS.map((name, model) => (
                        <tr key={name} className={model === WINNER ? 'bbc-wins-winner' : undefined}>
                            <th>Model {name}</th>
                            <td className="bbc-wins-bar"><span style={{ width: `${(result.picks[model] / most) * 100}%` }} /></td>
                            <td className="bbc-wins-count">{count(result.picks[model])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <Steps
                step={step}
                items={[
                    <>How many of the {count(DRAWS)} draws picked each model. {NAME}, the evaluation’s pick, won {count(result.picks[WINNER])}. Another model won the other {count(others)}, and then that model’s left-out score was the draw’s number.</>,
                    <>So {one(result.mean)} is not {NAME}’s own score. It is what <strong>this way of picking</strong> gives on average: the best of these six models, on {SPLITS} months.</>,
                    <>It is used as the estimate for {NAME} because {NAME} is what this way of picking gave us.</>,
                    <>If one model won every draw, the estimated selection bias would be close to 0. The more the wins are spread, the more the pick owes to luck.</>,
                ]}
            />
        </>
    );
};
export const whoWins: Slide = { title: WINS_TITLE, steps: 3, content: ({ step }) => <WhoWins step={step} /> };

const CAUTIOUS_TITLE = 'Why the estimate is cautious';
const CAUTIOUS = [
    <>A draw counts {SPLITS} months, but some are the same month two or three times, and <strong>a repeated month brings nothing new</strong>. So each draw picks on fewer different months than the evaluation: about {DISTINCT} of the {SPLITS}, on average.</>,
    <>With less to pick on, a model that is not the best wins more often, and it does worse on the left-out months. That pulls the average down.</>,
    <>The estimated selection bias is therefore a little too large, on average. On {MANY_TABLES.tables} made-up tables like this one it averaged {MANY_TABLES.estimated} points, and what it should find averaged {MANY_TABLES.actual}.</>,
    <>With months that are independent of each other, as in these made-up tables, the error is on the safe side: on average the estimate says the model is a little worse than it is. <strong>On one evaluation it can still be well off, in either direction.</strong></>,
];
export const whyCautious: Slide = {
    title: CAUTIOUS_TITLE,
    steps: CAUTIOUS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={CAUTIOUS_TITLE} />
            <Points items={CAUTIOUS} step={step} />
        </>
    ),
};

const TIME_TITLE = 'The left-out months can be anywhere in time';
const TIME = [
    <>A model’s score changes over time for reasons that have nothing to do with picking: some months are easier to forecast, and later split points have more data to train on.</>,
    <>If the test months always come after the months used for picking, that change is mixed into the answer.</>,
    <>Here the left-out months lie among the drawn ones, over the whole period. Easier and harder months land on both sides.</>,
    <>No model is trained on its test this way: every score is already a forecast of months the model had not seen, and picking on a month trains nothing on it.</>,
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

const SHARED_TITLE = 'Neighbouring months can share luck';
const SHARED = [
    <>The forecasts of neighbouring split points cover some of the same months, and a model can do well through a whole outbreak. A left-out month next to a drawn one then shares some of its luck.</>,
    <>The pick has then seen part of its test, and the estimated selection bias comes out <strong>too small</strong>, not too large. On {SHARED_TABLES.tables} made-up tables where {SHARED_TABLES.shared} neighbouring months share luck, it averaged {SHARED_TABLES.estimated} points, and what it should find averaged {SHARED_TABLES.actual}.</>,
    <>A left-out month can instead be read only when it is more than {SHARED_TABLES.gap} months from every drawn one. Then the estimate averaged {SHARED_TABLES.estimatedWithGap} points.</>,
    <><strong>That takes many split points.</strong> With {SPLITS}, only about {Math.round(SHARED_TABLES.scored * 10)} of 10 draws have a month left to read.</>,
];
export const sharedLuck: Slide = {
    title: SHARED_TITLE,
    steps: SHARED.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={SHARED_TITLE} />
            <Points items={SHARED} step={step} />
        </>
    ),
};

const COMPARE_TITLE = 'Compared with what Chap does today';
const COMPARE = [
    ['What is measured', 'The model picked on all split points against the model picked on a window, both on later split points', 'The picked model’s own score on months it was not picked on'],
    ['Months to test on', 'Only split points after the window', 'Any months not drawn, over the whole period'],
    ['Months to pick on', 'Every window size from 1 up, then a curve read off at the full size', 'About two thirds of the months the evaluation has, so no curve is needed'],
    ['Besides the number', 'How many windows picked another model', 'How many draws picked another model'],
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
    <><strong>It only sees the luck that shows in the differences between these {SPLITS} months.</strong> A year unlike these two, or outbreaks that start to behave differently, is not in the draws.</>,
    <><strong>{SPLITS} split points is little.</strong> With blocks of {BLOCK} months there are only {BLOCKS} blocks to draw from, so the estimate is uncertain.</>,
    <><strong>It has not been tried on Chap data.</strong> The block length is a choice, and it changes the answer.</>,
];
export const limits: Slide = {
    title: LIMITS_TITLE,
    steps: LIMITS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={LIMITS_TITLE} />
            <Points items={LIMITS} step={step} />
            <Note>Source: Tsamardinos, Greasidou and Borboudakis (2018), Bootstrapping the out-of-sample predictions for efficient and accurate cross-validation, Machine Learning 107. The paper draws independent observations; drawing months in blocks is added here.</Note>
        </>
    ),
};
