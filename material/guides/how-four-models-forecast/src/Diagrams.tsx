import { Fragment, type ReactNode } from 'react';
import { i18n, N_, Note } from '@learning-material/deck';
import { useCaseSeries, useDataset } from '@learning-material/data';
import { carryForward, seasonLength, splitSeason } from './decompose';
import { casesDensity, negativeBinomial, normalDensity, poisson } from './shapes';
import './how-four-models-forecast.css';

// The pictures of the guide. Apart from SplitForecast, which draws the current case series, they are diagrams:
// textbook curves and boxes with no data in them.

const WIDTH = 1100;
const points = (values: number[], x: (index: number) => number, y: (value: number) => number, from = 0) =>
    values.map((value, index) => `${x(from + index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
const hidden = (shown: boolean) => (shown ? undefined : 'reveal-hidden');
/** `count` x values from `from` to `to`. */
const grid = (from: number, to: number, count = 160) => Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
/** A curve as an SVG path, closed down to `base` when it is filled. */
const curve = (xs: number[], ys: number[], base?: number) => {
    const line = xs.map((x, index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${ys[index].toFixed(1)}`).join(' ');
    return base === undefined ? line : `${line} L${xs[xs.length - 1].toFixed(1)},${base} L${xs[0].toFixed(1)},${base} Z`;
};

/**
 * The last two years of the current case series with both parts continued a quarter of a year ahead: the seasonal
 * pattern repeated (step 0), the rest held at its recent level (step 1), and their sum (step 2).
 */
export const SplitForecast = ({ step }: { step: number }) => {
    const dataset = useDataset();
    const series = useCaseSeries();
    const season = seasonLength(dataset.periodType);
    const split = season ? splitSeason(series.cases.map(({ value }) => value), season) : undefined;
    if (!season || !split) return <Note>{i18n.t('This view needs weekly or monthly data with at least two years of values.')}</Note>;

    const ahead = Math.round(season / 4);
    const history = 2 * season;
    const forecast = carryForward(split, season, ahead);
    const past = { logged: split.logged.slice(-history), seasonal: split.seasonal.slice(-history), rest: split.rest.slice(-history) };
    const all = [...past.logged, ...past.seasonal, ...past.rest, ...forecast.sum];
    const [min, max] = [Math.min(0, ...all), Math.max(...all)];
    const box = { height: 290, left: 20, right: 20, top: 44, bottom: 16 };
    const x = (index: number) => box.left + (index / (history + ahead - 1)) * (WIDTH - box.left - box.right);
    const y = (value: number) => box.top + (1 - (value - min) / (max - min || 1)) * (box.height - box.top - box.bottom);
    const legend: [string, string, boolean][] = [
        ['hfm-line-logged', i18n.t('Cases'), true],
        ['hfm-line-seasonal', i18n.t('Seasonal pattern, repeated'), true],
        ['hfm-line-rest', i18n.t('The rest, held at its recent level'), step >= 1],
        ['hfm-line-logged hfm-dashed', i18n.t('Added together'), step >= 2],
    ];
    return (
        <div className="hfm-split">
            <div className="hfm-legend">
                {legend.map(([line, label, shown]) => (
                    <span key={label} className={hidden(shown)}>
                        <svg viewBox="0 0 36 8" aria-hidden><line className={`hfm-line ${line}`} x1="0" x2="36" y1="4" y2="4" /></svg>{label}
                    </span>
                ))}
            </div>
            <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} ${box.height}`} role="img" aria-label={i18n.t('The seasonal pattern and the rest of the last two years, each continued ahead, and their sum')}>
                <rect className="hfm-ahead" x={x(history - 0.5)} y={box.top - 8} width={x(history + ahead - 1) - x(history - 0.5)} height={box.height - box.top - box.bottom + 16} />
                <text className="hfm-tick" x={x(history - 0.5) + 8} y={box.top - 16}>{i18n.t('Forecast')}</text>
                <line className="hfm-axis" x1={box.left} x2={WIDTH - box.right} y1={y(0)} y2={y(0)} />
                <polyline className="hfm-line hfm-line-logged hfm-faint" points={points(past.logged, x, y)} />
                <polyline className="hfm-line hfm-line-seasonal" points={points(past.seasonal, x, y)} />
                <polyline className="hfm-line hfm-line-seasonal hfm-dashed" points={points([past.seasonal[history - 1], ...forecast.seasonal], x, y, history - 1)} />
                <g className={hidden(step >= 1)}>
                    <polyline className="hfm-line hfm-line-rest" points={points(past.rest, x, y)} />
                    <polyline className="hfm-line hfm-line-rest hfm-dashed" points={points(forecast.rest, x, y, history)} />
                </g>
                <polyline className={`hfm-line hfm-line-logged hfm-dashed hfm-thick ${hidden(step >= 2) ?? ''}`} points={points(forecast.sum, x, y, history)} />
            </svg>
        </div>
    );
};

/** A normal distribution on the log scale (step 1) and what it becomes in cases (step 2). */
export const LogToCases = ({ step }: { step: number }) => {
    const [mean, sd] = [3, 0.5]; // log(1 + cases) of about 19 cases
    const panel = (left: number, values: number[], density: (value: number) => number, ticks: number[], title: string, axis: string) => {
        const [from, to] = [values[0], values[values.length - 1]];
        const heights = values.map(density);
        const top = Math.max(...heights);
        const x = (value: number) => left + 20 + ((value - from) / (to - from)) * 440;
        const xs = values.map(x);
        const ys = heights.map(height => 190 - (height / top) * 130);
        return (
            <>
                <text className="hfm-label" x={left + 20} y={28}>{title}</text>
                <path className="hfm-area" d={curve(xs, ys, 190)} />
                <path className="hfm-line hfm-line-seasonal" d={curve(xs, ys)} />
                <line className="hfm-axis" x1={left + 20} x2={left + 460} y1={190} y2={190} />
                {ticks.map(tick => <text key={tick} className="hfm-tick" x={x(tick)} y={214} textAnchor="middle">{tick}</text>)}
                <text className="hfm-tick" x={left + 240} y={244} textAnchor="middle">{axis}</text>
            </>
        );
    };
    return (
        <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} 250`} role="img" aria-label={i18n.t('A normal distribution on the log scale, and the same distribution in cases, with a longer tail upwards')}>
            <g className={hidden(step >= 1)}>
                {panel(0, grid(mean - 3 * sd, mean + 3 * sd), value => normalDensity(value, mean, sd), [2, 3, 4], i18n.t('On the log scale: the same on both sides'), i18n.t('log(1 + cases)'))}
            </g>
            <g className={hidden(step >= 2)}>
                <text className="hfm-arrow" x={550} y={130} textAnchor="middle">{'→'}</text>
                {panel(600, grid(0, Math.expm1(mean + 3 * sd)), value => casesDensity(value, mean, sd), [0, 20, 40, 60, 80], i18n.t('In cases: a longer tail upwards'), i18n.t('cases'))}
            </g>
        </svg>
    );
};

/** Boxes with arrows between them, shown one more for each step; `changed` boxes are highlighted. */
export const Pipeline = ({ step, boxes }: { step: number; boxes: { name: string; text: string; changed?: boolean }[] }) => (
    <div className={boxes.length === 4 ? 'flow flow-4' : 'flow'}>
        {boxes.map(({ name, text, changed }, index) => (
            <Fragment key={name}>
                {index > 0 && <span className={`flow-arrow ${hidden(index <= step) ?? ''}`} aria-hidden>{'→'}</span>}
                <div className={`flow-step ${changed ? 'flow-step-rule' : ''} ${hidden(index <= step) ?? ''}`} aria-hidden={index > step || undefined}>
                    <p><strong>{i18n.t(name)}</strong></p>
                    <p>{i18n.t(text)}</p>
                </div>
            </Fragment>
        ))}
    </div>
);

/** The ARIMA forecast as a curve (step 0), moved by the correction (step 1) and widened by the trees (step 2). */
export const WiderRange = ({ step }: { step: number }) => {
    const xs = grid(40, WIDTH - 40, 220);
    const bell = (centre: number, sd: number) => xs.map(x => 190 - normalDensity(x, centre, sd) * 20000);
    return (
        <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} 240`} role="img" aria-label={i18n.t('The ARIMA forecast as a curve, moved by the correction and then made wider')}>
            <line className="hfm-axis" x1={40} x2={WIDTH - 40} y1={190} y2={190} />
            <text className="hfm-tick" x={WIDTH - 40} y={222} textAnchor="end">{i18n.t('log(1 + cases)')}</text>
            <path className="hfm-line hfm-line-rest hfm-dashed" d={curve(xs, bell(400, 60))} />
            <text className="hfm-label" x={400} y={28} textAnchor="middle">{i18n.t('ARIMA')}</text>
            <g className={hidden(step >= 1)}>
                <path className="hfm-line hfm-line-seasonal" d={curve(xs, bell(620, 60))} />
                <text className="hfm-label hfm-label-accent" x={620} y={28} textAnchor="middle">{i18n.t('Moved by the correction')}</text>
                <text className="hfm-arrow" x={510} y={130} textAnchor="middle">{'→'}</text>
            </g>
            <g className={hidden(step >= 2)}>
                <path className="hfm-area" d={curve(xs, bell(620, 105), 190)} />
                <text className="hfm-label hfm-label-accent" x={790} y={120}>{i18n.t('Wider where the trees disagree')}</text>
            </g>
        </svg>
    );
};

const INPUT_ROWS = [N_('Cases'), N_('Rainfall'), N_('Mean temperature'), N_('Population'), N_('Time of year')];

/** What each network reads: one row for each input over 36 periods of history and 3 periods ahead, where the cases are unknown. */
export const InputWindow = () => {
    const [context, ahead, cell, left, row] = [36, 3, 18, 200, 34];
    const x = (period: number) => left + period * cell + (period >= context ? 14 : 0);
    return (
        <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} ${48 + INPUT_ROWS.length * row}`} role="img" aria-label={i18n.t('The inputs of the network: 36 periods of history and 3 periods ahead, where only the cases are unknown')}>
            <text className="hfm-label" x={x(0)} y={24}>{i18n.t('36 periods of history')}</text>
            <text className="hfm-label hfm-label-accent" x={x(context)} y={24}>{i18n.t('3 periods ahead')}</text>
            {INPUT_ROWS.map((name, index) => (
                <g key={name}>
                    <text className="hfm-tick" x={left - 14} y={40 + index * row + 21} textAnchor="end">{i18n.t(name)}</text>
                    {Array.from({ length: context + ahead }, (_, period) => (
                        <rect key={period} x={x(period)} y={40 + index * row} width={cell - 3} height={row - 6} rx={3}
                            className={period < context ? (index === 0 ? 'hfm-cell hfm-cell-cases' : 'hfm-cell') : index === 0 ? 'hfm-cell hfm-cell-unknown' : 'hfm-cell hfm-cell-ahead'} />
                    ))}
                </g>
            ))}
            <text className="hfm-label hfm-label-accent" x={x(context + ahead) + 12} y={40 + 21}>{i18n.t('← to forecast')}</text>
        </svg>
    );
};

/** A Poisson and a negative binomial distribution with the same mean. */
export const CountDistributions = () => {
    const max = 30;
    const [narrow, wide] = [poisson(10, max), negativeBinomial(10, 3, max)];
    const top = Math.max(...narrow);
    const x = (count: number) => 40 + (count / (max + 1)) * (WIDTH - 80);
    const bar = (probability: number) => (probability / top) * 170;
    const width = (WIDTH - 80) / (max + 1);
    return (
        <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} 270`} role="img" aria-label={i18n.t('A Poisson and a negative binomial distribution with the same mean: the negative binomial is wider')}>
            {narrow.map((probability, count) => <rect key={count} className="hfm-bar-narrow" x={x(count) + 2} y={220 - bar(probability)} width={width * 0.42} height={bar(probability)} />)}
            {wide.map((probability, count) => <rect key={count} className="hfm-bar-wide" x={x(count) + 2 + width * 0.45} y={220 - bar(probability)} width={width * 0.42} height={bar(probability)} />)}
            <line className="hfm-axis" x1={40} x2={WIDTH - 40} y1={220} y2={220} />
            {[0, 5, 10, 15, 20, 25, 30].map(count => <text key={count} className="hfm-tick" x={x(count) + width / 2} y={244} textAnchor="middle">{count}</text>)}
            <text className="hfm-tick" x={WIDTH - 40} y={266} textAnchor="end">{i18n.t('cases')}</text>
            <rect className="hfm-bar-narrow" x={700} y={20} width={18} height={18} />
            <text className="hfm-label" x={728} y={35}>{i18n.t('Poisson, mean 10')}</text>
            <rect className="hfm-bar-wide" x={700} y={50} width={18} height={18} />
            <text className="hfm-label hfm-label-accent" x={728} y={65}>{i18n.t('Negative binomial, mean 10')}</text>
        </svg>
    );
};

/** Five networks' distributions as thin curves (step 0) and all their samples together as one wider curve (step 1). */
export const Ensemble = ({ step }: { step: number }) => {
    const centres = [380, 470, 540, 620, 730];
    const xs = grid(40, WIDTH - 40, 220);
    const members = centres.map(centre => xs.map(x => normalDensity(x, centre, 70)));
    const pooled = xs.map((_, index) => members.reduce((sum, member) => sum + member[index], 0) / members.length);
    const y = (density: number) => 190 - density * 26000;
    return (
        <svg className="hfm-chart" viewBox={`0 0 ${WIDTH} 230`} role="img" aria-label={i18n.t('Five narrow distributions, one for each network, and the wider distribution of all their samples together')}>
            <line className="hfm-axis" x1={40} x2={WIDTH - 40} y1={190} y2={190} />
            <text className="hfm-tick" x={WIDTH - 40} y={220} textAnchor="end">{i18n.t('cases')}</text>
            <g className={hidden(step >= 1)}>
                <path className="hfm-area" d={curve(xs, pooled.map(y), 190)} />
                <text className="hfm-label hfm-label-accent" x={860} y={110}>{i18n.t('All samples together')}</text>
            </g>
            {members.map((member, index) => <path key={index} className="hfm-line hfm-line-rest hfm-thin" d={curve(xs, member.map(y))} />)}
            <text className="hfm-label" x={200} y={60} textAnchor="middle">{i18n.t('One curve for each network')}</text>
        </svg>
    );
};

/** Inputs on the left, shown one more for each step, then the model and what it returns. */
export const InputsToOutput = ({ step, inputs, model, output }: { step: number; inputs: ReactNode[]; model: ReactNode; output: ReactNode }) => (
    <div className="hfm-inputs">
        <div className="hfm-inputs-stack">
            {inputs.map((input, index) => <div key={index} className={`flow-step ${hidden(index <= step) ?? ''}`} aria-hidden={index > step || undefined}>{input}</div>)}
        </div>
        <span className={`flow-arrow ${hidden(step >= inputs.length) ?? ''}`} aria-hidden>{'→'}</span>
        <div className={`flow-step flow-step-rule ${hidden(step >= inputs.length) ?? ''}`}>{model}</div>
        <span className={`flow-arrow ${hidden(step >= inputs.length) ?? ''}`} aria-hidden>{'→'}</span>
        <div className={`flow-step ${hidden(step >= inputs.length) ?? ''}`}>{output}</div>
    </div>
);
