import './bbcSlides.css';
import { useMemo, type ReactNode } from 'react';
import { createSharedState, Heading, i18n, N_, Note, Points, rich, type Slide } from '@learning-material/deck';
import { ALL, averages, best, BLOCK, estimate, LONG_RUN, MANY_TABLES, MODELS, oneDraw, rng, SCORES, SHARED_TABLES, SPLITS } from '../bbc';
import { GridKey, one, ScoreGrid } from './ScoreGrid';

// BBC-CV explained on one made-up evaluation: the table of scores, one draw (first which months, then the pick), many
// draws, what the estimate is about and why it is cautious, and what the method does and does not say. Every number in
// the slide texts is computed from the table in ../bbc.ts. The draw and the 1,000 draws are shared between the slides
// that show them, so "Draw again" on one slide is the same draw on the next.

const FULL = averages(SCORES, ALL);
const WINNER = best(FULL);
/** A model's name on the slides: "Model A". */
const modelName = (model: number) => i18n.t('Model {{name}}', { name: MODELS[model] });
const BLOCKS = SPLITS / BLOCK;
const DRAWS = 1000;
/** How many different months a draw holds on average: each month misses all the blocks with chance (1 - BLOCK / SPLITS) ^ BLOCKS. */
const DISTINCT = Math.round(SPLITS * (1 - (1 - BLOCK / SPLITS) ** BLOCKS));
/** The months no block of a draw took. The pick is read on them, as on a test set, though no new data is involved: hence the quotes. */
const NOT_DRAWN = N_('Not drawn (“test”)');
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');
const count = (value: number) => value.toLocaleString('en');

// The first draw picks another model than the evaluation does, so the slides show that case without a click.
const FIRST_SEED = 24;
// `from` is the first draw the small histogram counts: every draw since the last reset.
const useDrawSeed = createSharedState({ seed: FIRST_SEED, from: FIRST_SEED });
const useRunSeed = createSharedState({ seed: 11 });
const useDraw = () => {
    const [{ seed }, update] = useDrawSeed();
    return [useMemo(() => oneDraw(SCORES, rng(seed)), [seed]), () => update({ seed: seed + 1 })] as const;
};
/** The draw on the slide, and the left-out score of every draw since the last reset, the one on the slide last. */
const useDrawHistory = () => {
    const [{ seed, from }, update] = useDrawSeed();
    const first = Math.min(from, seed);
    const values = useMemo(() => Array.from({ length: seed - first + 1 }, (_, index) => oneDraw(SCORES, rng(first + index)).leftOut), [seed, first]);
    return {
        draw: useMemo(() => oneDraw(SCORES, rng(seed)), [seed]),
        values,
        more: (draws: number) => update({ seed: seed + draws }),
        reset: () => update({ seed: FIRST_SEED, from: FIRST_SEED }),
    };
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

const TABLE_TITLE = N_('An evaluation is a table of scores');
export const scoreTable: Slide = {
    title: TABLE_TITLE,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TABLE_TITLE)} />
            <ScoreGrid
                scores={SCORES}
                columns={[
                    { label: i18n.t('Average, all {{months}} months', { months: SPLITS }), tone: 'all', values: FULL, pick: WINNER, hidden: step < 1 },
                    { label: i18n.t('In the long run'), tone: 'known', values: LONG_RUN, hidden: step < 2 },
                ]}
            />
            <GridKey draw={false} />
            <Steps
                step={step}
                items={[
                    rich(i18n.t('Each square is one finished result of the evaluation: a model was trained on the data up to that split point, and the score says how much better than the baseline model it forecast the months after. <strong>Here the scores are made up.</strong>')),
                    rich(i18n.t('The evaluation picks the model with the best average: <strong>{{model}}, {{score}}% better than the baseline model.</strong>', { model: modelName(WINNER), score: one(FULL[WINNER]) })),
                    rich(i18n.t('Because the scores are made up, we know what each model scores in the long run. {{model}} looks <strong>{{points}} points</strong> better than it is. A real evaluation cannot see that.', { model: modelName(WINNER), points: one(FULL[WINNER] - LONG_RUN[WINNER]) })),
                ]}
            />
            <p className="bbc-fine">
                {i18n.t('A detail: when a forecast is for several months, each score covers all of them, so neighbouring split points share months. That is why the method draws blocks of months, and uses a month that was not drawn only when it is far enough from the drawn ones.')}
            </p>
        </>
    ),
};

const DRAW_TITLE = N_('Draw months at random');
// One click per drawn block, then the months no block took.
const WhichMonths = ({ step }: { step: number }) => {
    const [draw, again] = useDraw();
    return (
        <>
            <Heading title={i18n.t(DRAW_TITLE)} lede={i18n.t('No model is trained again. Everything from here on uses the scores the evaluation already made.')} />
            <ScoreGrid
                scores={SCORES}
                counts={draw.counts}
                starts={draw.starts}
                shown={Math.min(step, BLOCKS)}
                leftShown={step > BLOCKS}
                columns={[
                    { label: i18n.t('Drawn months'), tone: 'drawn', values: draw.drawn, hidden: true },
                    { label: i18n.t(NOT_DRAWN), tone: 'left', values: [], hidden: true },
                ]}
            />
            <div className="bbc-row">
                <button type="button" className="bbc-button" onClick={again}>{i18n.t('Draw again')}</button>
                <GridKey draw />
            </div>
            <Steps
                step={step > BLOCKS ? 2 : Math.min(step, 1)}
                items={[
                    i18n.t('Draw {{blocks}} blocks of {{length}} months in a row, at random. Nothing is trained or split inside a block.', { blocks: BLOCKS, length: BLOCK }),
                    i18n.t('Blocks can overlap, and a block that passes December 2018 continues in January 2017. The number is how many times the month was drawn.'),
                    rich(i18n.t('Here {{months}} months were drawn 0 times. <strong>The months not drawn work as a “test” set</strong> for this draw: the pick never saw them.', { months: draw.leftOutCount })),
                ]}
            />
        </>
    );
};
export const whichMonths: Slide = { title: DRAW_TITLE, steps: BLOCKS + 1, content: ({ step }) => <WhichMonths step={step} /> };

const PICK_TITLE = N_('Pick again on the drawn months');
const LIVE = { low: -15, high: 40, bins: 11, width: 290, height: 156, base: 128 };
/** The left-out scores of the draws so far, as they come: the draw on the slide is the last, and its bar is marked. */
const LiveBars = ({ values }: { values: number[] }) => {
    const { low, high, bins, width, height, base } = LIVE;
    const x = (value: number) => 6 + ((Math.max(low, Math.min(high, value)) - low) / (high - low)) * (width - 12);
    const binOf = (value: number) => Math.min(bins - 1, Math.max(0, Math.floor(((value - low) / (high - low)) * bins)));
    const counts = new Array<number>(bins).fill(0);
    for (const value of values) counts[binOf(value)]++;
    const tallest = Math.max(4, ...counts);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const latest = binOf(values[values.length - 1]);
    return (
        <svg className="bbc-bars bbc-live-bars" viewBox={`0 0 ${width} ${height}`} role="img"
            aria-label={i18n.t('The score on the months not drawn of {{draws}} draws, with their average at {{average}}', { draws: count(values.length), average: one(mean) })}>
            {counts.map((draws, bin) => {
                const left = x(low + (bin * (high - low)) / bins);
                const right = x(low + ((bin + 1) * (high - low)) / bins);
                const tall = (draws / tallest) * (base - 8);
                return <rect key={bin} className={bin === latest ? 'bbc-live-latest' : undefined} x={left + 1.5} y={base - tall} width={right - left - 3} height={tall} rx={2} />;
            })}
            <line className="bbc-axis" x1={6} x2={width - 6} y1={base} y2={base} />
            {[-10, 10, 30].map(tick => (
                <text key={tick} x={x(tick)} y={height - 6} textAnchor="middle">{tick}</text>
            ))}
            <line className="bbc-line-estimate" x1={x(mean)} x2={x(mean)} y1={4} y2={base} />
        </svg>
    );
};

const PickAgain = ({ step }: { step: number }) => {
    const { draw, values, more, reset } = useDrawHistory();
    const picked = modelName(draw.pick);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    return (
        <>
            <Heading title={i18n.t(PICK_TITLE)} />
            <div className="bbc-live">
                <div>
                    <ScoreGrid
                        scores={SCORES}
                        counts={draw.counts}
                        starts={draw.starts}
                        focus={step < 1 ? 'drawn' : 'left'}
                        pick={draw.pick}
                        columns={[
                            { label: i18n.t('Drawn months'), tone: 'drawn', values: draw.drawn, pick: draw.pick },
                            { label: i18n.t(NOT_DRAWN), tone: 'left', values: MODELS.map((_, model) => (model === draw.pick ? draw.leftOut : undefined)), pick: draw.pick, hidden: step < 1 },
                        ]}
                    />
                    <GridKey draw />
                </div>
                <div className="bbc-live-side">
                    <div className={step < 1 ? 'reveal-hidden' : undefined} aria-hidden={step < 1 || undefined}>
                        <p className="bbc-live-title">{i18n.t('Score on the “test” set, per draw')}</p>
                        <LiveBars values={values} />
                        <p className="bbc-live-says">
                            {rich(i18n.t('<strong>{{draws}}</strong> draws, average <strong>{{average}}</strong>', {
                                count: values.length,
                                draws: count(values.length),
                                average: one(mean),
                                defaultValue: '<strong>{{draws}}</strong> draw, average <strong>{{average}}</strong>',
                                defaultValue_plural: '<strong>{{draws}}</strong> draws, average <strong>{{average}}</strong>',
                            }))}
                        </p>
                    </div>
                    <div className="bbc-live-buttons">
                        <button type="button" className="bbc-button" onClick={() => more(1)}>{i18n.t('Draw again')}</button>
                        <button type="button" className="bbc-button" onClick={() => more(10)}>{i18n.t('10 times')}</button>
                        <button type="button" className="bbc-button bbc-button-quiet" onClick={reset}>{i18n.t('Reset')}</button>
                    </div>
                </div>
            </div>
            <Steps
                step={step}
                items={[
                    rich(i18n.t('Pick the best model on the drawn months only. A month drawn twice counts twice. Here: <strong>{{model}}</strong>, with an average of {{average}}.', { model: picked, average: one(draw.drawn[draw.pick]) })),
                    rich(i18n.t('Read {{model}}’s score on the months not drawn, the “test” set: <strong>{{score}}</strong>. This pick never saw them, so there it has no luck from being picked.', { model: picked, score: one(draw.leftOut) })),
                    draw.pick === WINNER
                        ? rich(i18n.t('This draw picked the same model as the evaluation. Other draws pick another model, and then <strong>that model’s</strong> score on the “test” set is read.'))
                        : rich(i18n.t('This draw picked another model than the evaluation’s {{evaluationModel}}. Then <strong>{{model}}’s</strong> score on the “test” set is read, not {{evaluationModel}}’s: {{evaluationModel}} was picked on all {{months}} months, these too.', { evaluationModel: modelName(WINNER), model: picked, months: SPLITS })),
                ]}
            />
        </>
    );
};
export const pickAgain: Slide = { title: PICK_TITLE, steps: 2, content: ({ step }) => <PickAgain step={step} /> };

const MANY_TITLE = N_('Repeat the draw many times');
const LOW = -15;
const HIGH = 40;
const BINS = 22;
const ManyDraws = ({ step }: { step: number }) => {
    const [result, again] = useRuns();
    const width = 1000;
    const height = 194;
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
            <Heading title={i18n.t(MANY_TITLE)} />
            <svg className="bbc-bars" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t('The score on the months not drawn of {{draws}} draws, with their average at {{average}}', { draws: count(DRAWS), average: one(result.mean) })}>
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
                <button type="button" className="bbc-button" onClick={again}>{i18n.t('Run {{draws}} new draws', { draws: count(DRAWS) })}</button>
                <p className="bbc-key">
                    <span><i className="bbc-key-left" />{i18n.t('score on the “test” set of one draw')}</span>
                    <span><i className="bbc-key-line bbc-line-estimate" />{i18n.t('their average')}</span>
                    <span className={hide(step < 1).trim()}><i className="bbc-key-line bbc-line-evaluation" />{i18n.t('score in the evaluation')}</span>
                    <span className={hide(step < 2).trim()}><i className="bbc-key-line bbc-line-known" />{i18n.t('{{model}} in the long run', { model: modelName(WINNER) })}</span>
                </p>
            </div>
            <Steps
                step={step}
                items={[
                    rich(i18n.t('Each draw gives one number: the score of the model that draw picked, on the months not drawn (the “test” set). The estimate is the average of the {{draws}} numbers: <strong>{{estimate}}</strong>.', { draws: count(DRAWS), estimate: one(result.mean) })),
                    rich(i18n.t('The evaluation said {{score}}. The difference, <strong>{{bias}} points</strong>, is the estimated selection bias.', { score: one(FULL[WINNER]), bias: one(FULL[WINNER] - result.mean) })),
                    i18n.t('In the long run {{model}} scores {{longRun}}, so the estimate takes away part of the optimism, not all of it. One draw says little: the draws spread from about {{low}} to {{high}}. Only their average is used.', { model: modelName(WINNER), longRun: LONG_RUN[WINNER], low: Math.round(result.low), high: Math.round(result.high) }),
                    rich(i18n.t('A different model can win in each draw. That is the point: we estimate the score of <strong>“the model that wins”</strong>, not of one model. If one model always wins, the bias is small.')),
                ]}
            />
        </>
    );
};
export const manyDrawsSlide: Slide = { title: MANY_TITLE, steps: 3, content: ({ step }) => <ManyDraws step={step} /> };

const WINS_TITLE = N_('The draws do not always pick the same model');
const WhoWins = ({ step }: { step: number }) => {
    const [result] = useRuns();
    const most = Math.max(...result.picks);
    const others = DRAWS - result.picks[WINNER];
    return (
        <>
            <Heading title={i18n.t(WINS_TITLE)} />
            <table className="bbc-wins" aria-label={i18n.t('How many of the {{draws}} draws picked each model', { draws: count(DRAWS) })}>
                <tbody>
                    {MODELS.map((name, model) => (
                        <tr key={name} className={model === WINNER ? 'bbc-wins-winner' : undefined}>
                            <th>{i18n.t('Model {{name}}', { name })}</th>
                            <td className="bbc-wins-bar"><span style={{ width: `${(result.picks[model] / most) * 100}%` }} /></td>
                            <td className="bbc-wins-count">{count(result.picks[model])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <Steps
                step={step}
                items={[
                    i18n.t('How many of the {{draws}} draws picked each model. {{model}}, the evaluation’s pick, won {{wins}}. Another model won the other {{others}}, and then that model’s score on the “test” set was the draw’s number.', { draws: count(DRAWS), model: modelName(WINNER), wins: count(result.picks[WINNER]), others: count(others) }),
                    rich(i18n.t('So {{estimate}} is not {{model}}’s own score. It is what <strong>this way of picking</strong> gives on average: the best of these six models, on {{months}} months.', { estimate: one(result.mean), model: modelName(WINNER), months: SPLITS })),
                    i18n.t('It is used as the estimate for {{model}} because {{model}} is what this way of picking gave us.', { model: modelName(WINNER) }),
                    i18n.t('If one model won every draw, the estimated selection bias would be close to 0. The more the wins are spread, the more the pick owes to luck.'),
                ]}
            />
        </>
    );
};
export const whoWins: Slide = { title: WINS_TITLE, steps: 3, content: ({ step }) => <WhoWins step={step} /> };

const CAUTIOUS_TITLE = N_('Why the estimate is cautious');
const cautious = () => [
    rich(i18n.t('A draw counts {{months}} months, but some are the same month two or three times, and <strong>a repeated month brings nothing new</strong>. So each draw picks on fewer different months than the evaluation: about {{distinct}} of the {{months}}, on average.', { months: SPLITS, distinct: DISTINCT })),
    i18n.t('With less to pick on, a model that is not the best wins more often, and it does worse on the months not drawn. That pulls the average down.'),
    i18n.t('The estimated selection bias is therefore a little too large, on average. On {{tables}} made-up tables like this one it averaged {{estimated}} points, and what it should find averaged {{actual}}.', { tables: MANY_TABLES.tables, estimated: MANY_TABLES.estimated, actual: MANY_TABLES.actual }),
    rich(i18n.t('With months that are independent of each other, as in these made-up tables, the error is on the safe side: on average the estimate says the model is a little worse than it is. <strong>On one evaluation it can still be well off, in either direction.</strong>')),
];
export const whyCautious: Slide = {
    title: CAUTIOUS_TITLE,
    steps: cautious().length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(CAUTIOUS_TITLE)} />
            <Points items={cautious()} step={step} />
        </>
    ),
};

const TIME_TITLE = N_('The months not drawn can be anywhere in time');
const TIME = [
    N_('A model’s score changes over time for reasons that have nothing to do with picking: some months are easier to forecast, and later split points have more data to train on.'),
    N_('If the test months always come after the months used for picking, that change is mixed into the answer.'),
    N_('Here the months not drawn lie among the drawn ones, over the whole period. Easier and harder months land on both sides.'),
    N_('No model is trained on its test this way: every score is already a forecast of months the model had not seen, and picking on a month trains nothing on it.'),
];
export const anywhereInTime: Slide = {
    title: TIME_TITLE,
    steps: TIME.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TIME_TITLE)} />
            <Points items={TIME.map(text => i18n.t(text))} step={step} />
        </>
    ),
};

const SHARED_TITLE = N_('Neighbouring months can share luck');
const shared = () => [
    i18n.t('The forecasts of neighbouring split points cover some of the same months, and a model can do well through a whole outbreak. A month not drawn, next to a drawn one, then shares some of its luck.'),
    rich(i18n.t('The pick has then seen part of its test, and the estimated selection bias comes out <strong>too small</strong>, not too large. On {{tables}} made-up tables where {{shared}} neighbouring months share luck, it averaged {{estimated}} points, and what it should find averaged {{actual}}.', { tables: SHARED_TABLES.tables, shared: SHARED_TABLES.shared, estimated: SHARED_TABLES.estimated, actual: SHARED_TABLES.actual })),
    i18n.t('A month not drawn can instead be read only when it is more than {{gap}} months from every drawn one. Then the estimate averaged {{estimated}} points.', { gap: SHARED_TABLES.gap, estimated: SHARED_TABLES.estimatedWithGap }),
    rich(i18n.t('<strong>That takes many split points.</strong> With {{months}}, only about {{scored}} of 10 draws have a month left to read.', { months: SPLITS, scored: Math.round(SHARED_TABLES.scored * 10) })),
];
export const sharedLuck: Slide = {
    title: SHARED_TITLE,
    steps: shared().length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(SHARED_TITLE)} />
            <Points items={shared()} step={step} />
        </>
    ),
};

const COMPARE_TITLE = N_('Compared with what Chap does today');
const COMPARE = [
    [N_('What is measured'), N_('The model picked on all split points against the model picked on a window, both on later split points'), N_('The picked model’s own score on months it was not picked on')],
    [N_('Months to test on'), N_('Only split points after the window'), N_('Any months not drawn, over the whole period')],
    [N_('Months to pick on'), N_('Every window size from 1 up, then a curve read off at the full size'), N_('About two thirds of the months the evaluation has, so no curve is needed')],
    [N_('Besides the number'), N_('How many windows picked another model'), N_('How many draws picked another model')],
];
export const comparedWithToday: Slide = {
    title: COMPARE_TITLE,
    steps: COMPARE.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(COMPARE_TITLE)} />
            <table className="bbc-compare">
                <thead>
                    <tr><th /><th>{i18n.t('Today')}</th><th>{'BBC-CV'}</th></tr>
                </thead>
                <tbody>
                    {COMPARE.map(([what, today, bbc], row) => (
                        <tr key={what} className={row <= step ? undefined : 'reveal-hidden'} aria-hidden={row > step || undefined}>
                            <th>{i18n.t(what)}</th><td>{i18n.t(today)}</td><td>{i18n.t(bbc)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    ),
};

const LIMITS_TITLE = N_('What it does not tell us');
const limitsText = () => [
    rich(i18n.t('<strong>It only sees the luck that shows in the differences between these {{months}} months.</strong> A year unlike these two, or outbreaks that start to behave differently, is not in the draws.', { months: SPLITS })),
    rich(i18n.t('<strong>{{months}} split points is little.</strong> With blocks of {{length}} months there are only {{blocks}} blocks to draw from, so the estimate is uncertain.', { months: SPLITS, length: BLOCK, blocks: BLOCKS })),
    rich(i18n.t('<strong>It has not been tried on Chap data.</strong> The block length is a choice, and it changes the answer.')),
];
export const limits: Slide = {
    title: LIMITS_TITLE,
    steps: limitsText().length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(LIMITS_TITLE)} />
            <Points items={limitsText()} step={step} />
            <Note>{i18n.t('Source: Tsamardinos, Greasidou and Borboudakis (2018), Bootstrapping the out-of-sample predictions for efficient and accurate cross-validation, Machine Learning 107. The paper draws independent observations; drawing months in blocks is added here.')}</Note>
        </>
    ),
};
