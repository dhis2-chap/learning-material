import './readingBands.css';
import './maeByHand.css';
import './logScale.css';
import { useMemo, type ReactNode } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { compareScales, scaled } from './logScale.compute';
import { bandsView, type BandsView } from './readingBands.data';

// Why Chap scores on log(1 + cases), on the invented forecast of 'Reading the bands' (cleared as custom-data): that
// forecast is the small district, and the same forecast with ten times the cases is the large one, so the model is
// as far off in percent in both. First in cases, where the large district decides the average, then on the log scale,
// where both count the same. Which one is right is up to the person comparing models: the point is that it changes the metric.

const TITLE = N_('Why we use the log scale');
/** How many times more cases the large district has. */
const FACTOR = 10;
const CHART = { width: 700, height: 250, left: 58, right: 112, top: 22, bottom: 34 };
const CASE_TICKS = [0, 250, 500, 750, 1000];
const LOG_TICKS = [10, 30, 100, 300, 1000];

const line = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');

/** Both districts in one plot, on the case scale or the log scale: median, reported, and a stick for each miss. */
const TwoDistricts = ({ view, log, errors }: { view: BandsView; log: boolean; errors: boolean }) => {
    const { before, weeks } = view;
    const districts = [
        { name: i18n.t('Small district'), before, weeks },
        { name: i18n.t('Large district'), before: before.map(value => value * FACTOR), weeks: scaled(weeks, FACTOR) },
    ];
    const ticks = log ? LOG_TICKS : CASE_TICKS;
    const scale = (value: number) => (log ? Math.log1p(value) : value);
    const [low, high] = log ? [scale(8), scale(1300)] : [0, 1100];
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const slot = plotWidth / (before.length + weeks.length);
    const xOf = (index: number) => CHART.left + (index + 0.5) * slot;
    const yOf = (value: number) => CHART.top + plotHeight - ((scale(value) - low) / (high - low)) * plotHeight;
    const xs = weeks.map((_, index) => xOf(before.length + index));
    const splitX = CHART.left + before.length * slot;

    return (
        <svg className="reading-bands-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={
                log
                    ? i18n.t('The same invented forecast in a small district and in one with {{factor}} times the cases, on the log scale', { factor: FACTOR })
                    : i18n.t('The same invented forecast in a small district and in one with {{factor}} times the cases, on the case scale', { factor: FACTOR })
            }>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="reading-bands-grid" />
                    <text x={CHART.left - 8} y={yOf(value) + 5} className="reading-bands-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <text x={CHART.left - 50} y={CHART.top - 8} className="reading-bands-tick">{log ? i18n.t('cases, log scale') : i18n.t('cases')}</text>
            {weeks.map((week, index) => (
                <text key={week.week} x={xs[index]} y={CHART.top + plotHeight + 22} className="reading-bands-tick" textAnchor="middle">{week.week}</text>
            ))}
            <line x1={splitX} x2={splitX} y1={CHART.top} y2={CHART.top + plotHeight} className="reading-bands-split" />
            {districts.map(district => (
                <g key={district.name}>
                    <polyline points={line(xs, district.weeks.map(week => yOf(week.median)))} className="reading-bands-median" />
                    {errors && district.weeks.map((week, index) => (
                        <line key={week.week} x1={xs[index]} x2={xs[index]} y1={yOf(week.median)} y2={yOf(week.reported)} className="reading-bands-error" />
                    ))}
                    <polyline className="reading-bands-reported"
                        points={line([...district.before.map((_, index) => xOf(index)), ...xs], [...district.before, ...district.weeks.map(week => week.reported)].map(yOf))} />
                    <text x={CHART.width - CHART.right + 10} y={yOf(district.weeks.at(-1)!.median) + 5} className="reading-bands-label">{district.name}</text>
                </g>
            ))}
        </svg>
    );
};

const Result = ({ title, small, large, average, digits, hidden, children }: { title: string; small: number; large: number; average: number; digits: number; hidden: boolean; children: ReactNode }) => (
    <div className={hidden ? 'log-scale-result reveal-hidden' : 'log-scale-result'} aria-hidden={hidden || undefined}>
        <h3>{title}</h3>
        <dl>
            <div><dt>{i18n.t('Small district')}</dt><dd>{small.toFixed(digits)}</dd></div>
            <div><dt>{i18n.t('Large district')}</dt><dd>{large.toFixed(digits)}</dd></div>
            <div className="log-scale-average"><dt>{i18n.t('Average')}</dt><dd>{average.toFixed(digits)}</dd></div>
        </dl>
        <p>{children}</p>
    </div>
);

const LogScale = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    const result = useMemo(() => compareScales(view.weeks, FACTOR), [view]);
    const log = step >= 2;
    return (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('The same forecast in two districts. The large one has {{factor}} times the cases.', { factor: FACTOR })} />
            <div className="mae-layout log-scale-layout">
                <div>
                    <TwoDistricts view={view} log={log} errors />
                    <p className="muted log-scale-legend">
                        <span className="log-scale-key log-scale-key-median" />{i18n.t('median')}
                        <span className="log-scale-key log-scale-key-reported" />{i18n.t('reported')}
                        <span className="log-scale-key log-scale-key-error" />{i18n.t('how far off')}
                        <strong>{log ? i18n.t('Log scale: each step up is about 3 times more cases.') : i18n.t('Normal scale: each step up is 250 more cases.')}</strong>
                    </p>
                    <p className={step < 3 ? 'muted log-scale-chap reveal-hidden' : 'muted log-scale-chap'} aria-hidden={step < 3 || undefined}>
                        {i18n.t('In Chap, CRPS and the Winkler score come on the log scale too, as “(log1p)”: log(1 + cases). MAE does not; it is used here because it is easy to work out.')}
                    </p>
                </div>
                <div className="log-scale-results">
                    <Result title={i18n.t('MAE in cases')} {...result.cases} digits={1} hidden={step < 1}>
                        {i18n.t('The large district decides the average.')}
                    </Result>
                    <Result title={i18n.t('MAE on the log scale')} {...result.log} digits={2} hidden={step < 3}>
                        {i18n.t('Both districts count the same.')}
                    </Result>
                </div>
            </div>
            <p className={step < 3 ? 'log-scale-conclusion reveal-hidden' : 'log-scale-conclusion'} aria-hidden={step < 3 || undefined}>
                {rich(i18n.t('<strong>The scale changes what a metric says.</strong> Which one to use depends on whether large districts should count more.'))}
            </p>
        </>
    );
};

export const logScale: Slide = {
    title: TITLE,
    part: 0,
    steps: 3,
    content: ({ step }) => <LogScale step={step} />,
};
