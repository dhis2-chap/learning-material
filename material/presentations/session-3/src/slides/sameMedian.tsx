import './sameMedian.css';
import { Callout, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';

// 'Four forecasts with the same median and different bands'. What CRPS captures and MAE does not, on Chap data: four configured models from one modeling package (the
// configurable baseline model) that make the same median forecast and differ only in the width of the band
// (`spread_factor` 0, 0.5, 1 and 2). Their MAE is the same; their CRPS is not. The metrics are for each whole backtest,
// the plots one org unit at one split (`sameMedian` in chap-data.ts).

const TITLE = N_('Four forecasts with the same median and different bands');
/** What each configuration is called on the slide, by its `spread_factor`. */
const NAMES: Record<string, string> = { '0': N_('No band'), '0.5': N_('Narrow band'), '1': N_('Band unchanged'), '2': N_('Wide band') };
const CHART = { width: 300, height: 170, left: 38, right: 6, top: 10, bottom: 10 };
/** The top of every plot. The wide band goes far above it and is cut there, so the four plots share one scale. */
const MAX_Y = 60;
const TICKS = [0, 20, 40, 60];
const decimal = (value: number) => value.toFixed(1);

type Configuration = (typeof chap.data.sameMedian.configurations)[number];

const points = (xs: number[], ys: number[]) => xs.map((x, index) => `${x},${ys[index]}`).join(' ');
const band = (xs: number[], low: number[], high: number[]) => `M${points(xs, high).replaceAll(' ', ' L')} L${points([...xs].reverse(), [...low].reverse()).replaceAll(' ', ' L')} Z`;

const BandChart = ({ configuration, name }: { configuration: Configuration; name: string }) => {
    const { reported, splitPeriod } = chap.data.sameMedian;
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const xOf = (index: number) => CHART.left + ((index + 0.5) / reported.length) * plotWidth;
    const yOf = (value: number) => CHART.top + plotHeight - (value / MAX_Y) * plotHeight;
    const at = (period: string) => xOf(reported.findIndex(item => item.period === period));
    const xs = configuration.forecast.map(week => at(week.period));
    const quantile = (index: number) => configuration.forecast.map(week => yOf(week.quantiles[index]));
    const splitX = at(splitPeriod) - plotWidth / reported.length / 2;
    const clip = `same-median-clip-${name.replaceAll(' ', '-')}`;
    return (
        <svg className="same-median-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={i18n.t('{{name}}: a {{weeks}}-week forecast for one org unit with its 80% and 50% bands, its median and the cases reported (simulated)', { name: i18n.t(name), weeks: configuration.forecast.length })}>
            <clipPath id={clip}>
                <rect x={CHART.left} y={CHART.top} width={plotWidth} height={plotHeight} />
            </clipPath>
            {TICKS.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="same-median-grid" />
                    <text x={CHART.left - 6} y={yOf(value) + 5} className="same-median-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <g clipPath={`url(#${clip})`}>
                <path d={band(xs, quantile(0), quantile(4))} className="same-median-wide" />
                <path d={band(xs, quantile(1), quantile(3))} className="same-median-mid" />
                <polyline points={points(xs, quantile(2))} className="same-median-median" />
                <line x1={splitX} x2={splitX} y1={CHART.top} y2={CHART.top + plotHeight} className="same-median-split" />
                <polyline points={points(reported.map((_, index) => xOf(index)), reported.map(item => yOf(item.value ?? 0)))} className="same-median-reported" />
            </g>
        </svg>
    );
};

const SameMedianSlide = ({ step }: { step: number }) => {
    const { configurations, splits, orgUnits } = chap.data.sameMedian;
    const last = configurations.length;
    /** How far up the widest band goes, in whole tens of cases: the plots stop at MAX_Y. */
    const top = Math.round(Math.max(...configurations.flatMap(item => item.forecast.map(week => week.quantiles[4]))) / 10) * 10;
    return (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('Four configured models from one modeling package. The same median forecast, so the same MAE.')} />
            <div className="same-median-row">
                {configurations.map((configuration, index) => {
                    const name = NAMES[String((configuration.options as { spread_factor?: number } | null)?.spread_factor)] ?? configuration.model;
                    return (
                        <div key={configuration.model} className={step < index ? 'same-median-item reveal-hidden' : 'same-median-item'} aria-hidden={step < index || undefined}>
                            <h3>{i18n.t(name)}</h3>
                            <BandChart configuration={configuration} name={name} />
                            <p>{rich(i18n.t('MAE <strong>{{mae}}</strong>', { mae: decimal(configuration.mae) }))}</p>
                            <p className="same-median-crps">{rich(i18n.t('CRPS <strong>{{crps}}</strong>', { crps: decimal(configuration.crps) }))}</p>
                        </div>
                    );
                })}
            </div>
            <p className="same-median-legend">
                <span><i className="same-median-key same-median-key-reported" />{i18n.t('reported (simulated cases)')}</span>
                <span><i className="same-median-key same-median-key-median" />{i18n.t('median')}</span>
                <span><i className="same-median-key same-median-key-mid" />{i18n.t('50% band')}</span>
                <span><i className="same-median-key same-median-key-wide" />{i18n.t('80% band')}</span>
                <span>{i18n.t('MAE and CRPS: the whole backtest ({{splits}} splits, {{orgUnits}} org units). Plots: one org unit, one split. The wide band goes up to {{top}} cases, above the plot.', { splits: splits ?? '', orgUnits: orgUnits ?? '', top })}</span>
            </p>
            <div className={step < last ? 'same-median-callout reveal-hidden' : 'same-median-callout'} aria-hidden={step < last || undefined}>
                <Callout>
                    <p>{i18n.t('MAE is the same for all four. CRPS is lowest for the third, and higher with a narrower or a wider band.')}</p>
                </Callout>
            </div>
        </>
    );
};

export const sameMedian: Slide = {
    title: TITLE,
    part: 0,
    steps: 4,
    content: ({ step }) => <SameMedianSlide step={step} />,
};
