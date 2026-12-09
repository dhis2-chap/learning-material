import './whatAModelGives.css';
import { comparePeriodIds } from '@learning-material/data';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';
import { chap } from './chap-data';

// 'What a model gives Chap': the latest Chap forecast of the deck's snapshot (simulated weekly dengue, one province).
// Step 0 draws its samples as dots: the API gives quantiles, not samples, so each week's dots are evenly spread
// quantiles of its samples (`forecastSamples` in chap-data.ts). Step 1 draws the bands from Chap's own 10, 25, 50, 75
// and 90% quantiles of the same forecast (`forecast`), as the Modeling App does. Then, one at a time, how the methods
// of 'Many methods fit that definition' make samples.

const METHODS = [
    N_('<strong>Simple rules:</strong> scale the last reported week by the changes seen at the same time of year in earlier years'),
    N_('<strong>Bayesian regression:</strong> draw from the posterior predictive distribution'),
    N_('<strong>Machine learning:</strong> take the forecasts of an ensemble of models, or add errors resampled from training'),
    N_('<strong>Mechanistic models:</strong> run the simulation many times, drawing parameters and noise each run'),
    N_('<strong>Models that are not fitted:</strong> run with parameter values across the range given in the literature'),
    N_('<strong>Automatic model selection:</strong> give the samples of the model it picks, or a mix of several models'),
];

/** Weeks of reported cases shown before the forecast. */
const WEEKS_BEFORE = 8;
const CHART = { width: 760, height: 400, left: 44, right: 12, top: 16, bottom: 40 };

const path = (points: [number, number][]) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join(' ');
const area = (xs: number[], low: number[], high: number[]) =>
    `${path(xs.map((x, index): [number, number] => [x, high[index]]))} ${path(xs.map((x, index): [number, number] => [x, low[index]]).reverse()).replace('M', 'L')} Z`;

const SamplesChart = ({ bands }: { bands: boolean }) => {
    const { forecastSamples, forecast } = chap.data;
    const weeks = forecastSamples.weeks;
    // Weeks without a reported value (the last ones before the forecast, here) keep their place but have no line.
    const before = [...forecast.actualCases].sort((a, b) => comparePeriodIds(a.pe, b.pe)).slice(-WEEKS_BEFORE);
    const reported = before.flatMap((item, index) => (item.value == null ? [] : [[index, item.value] as [number, number]]));
    const quantile = (period: string, level: number) => forecast.entries.find(entry => entry.period === period && entry.quantile === level)?.value ?? 0;
    const slots = before.length + weeks.length;
    const top = Math.max(...reported.map(([, value]) => value), ...weeks.flatMap(week => week.values));
    const tick = top > 20 ? 10 : top > 10 ? 5 : 2;
    const maxY = Math.ceil(top / tick) * tick;
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const slot = plotWidth / slots;
    const xOf = (index: number) => CHART.left + (index + 0.5) * slot;
    const yOf = (value: number) => CHART.top + plotHeight - (value / maxY) * plotHeight;
    const xs = weeks.map((_, index) => xOf(before.length + index));
    const band = (level: number) => weeks.map(week => yOf(quantile(week.period, level)));
    const splitX = CHART.left + before.length * slot;
    const ticks = Array.from({ length: maxY / tick + 1 }, (_, index) => index * tick);
    return (
        <svg className="model-gives-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img"
            aria-label={i18n.t('A forecast {{weeks}} weeks ahead: many possible case numbers for each week, and the bands Chap draws from them', { weeks: weeks.length })}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="model-gives-grid" />
                    <text x={CHART.left - 8} y={yOf(value) + 5} className="model-gives-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <line x1={splitX} x2={splitX} y1={CHART.top} y2={CHART.top + plotHeight} className="model-gives-split" />
            <text x={splitX - 8} y={CHART.height - 12} className="model-gives-tick" textAnchor="end">{i18n.t('Reported')}</text>
            <text x={splitX + 8} y={CHART.height - 12} className="model-gives-tick">{i18n.t('Weeks ahead: 1 to {{weeks}}', { weeks: weeks.length })}</text>
            <g className={bands ? undefined : 'model-gives-hidden'}>
                <path d={area(xs, band(0.1), band(0.9))} className="model-gives-wide" />
                <path d={area(xs, band(0.25), band(0.75))} className="model-gives-mid" />
                <path d={path(xs.map((x, index): [number, number] => [x, band(0.5)[index]]))} className="model-gives-median" />
            </g>
            {weeks.map((week, index) =>
                week.values.map((value, sample) => (
                    <circle key={`${week.period}-${sample}`} cx={xs[index] + ((sample * 7) % 9 - 4) * slot * 0.06} cy={yOf(value)} r={3.2}
                        className={bands ? 'model-gives-sample model-gives-sample-faint' : 'model-gives-sample'} />
                )),
            )}
            <path d={path(reported.map(([index, value]) => [xOf(index), yOf(value)]))} className="model-gives-reported" />
        </svg>
    );
};

export const whatAModelGives: Slide = {
    title: N_('What a model gives Chap'),
    part: 2,
    steps: 1 + METHODS.length,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('What a model gives Chap')} lede={i18n.t('Samples for each org unit and each period ahead, in the same table whatever the method: one row per org unit and period, one column per sample.')} />
            <div className="model-gives">
                <div>
                    <SamplesChart bands={step >= 1} />
                    <p className="model-gives-text">
                        {step === 0
                            ? rich(i18n.t('<strong>Samples:</strong> many possible case numbers for each week ahead. The dots stand for them: {{samples}} values spread evenly through each week’s samples.', { samples: chap.data.forecastSamples.weeks[0]?.values.length ?? 0 }))
                            : rich(i18n.t('<strong>Bands:</strong> Chap turns the samples into the bands of the Modeling App. 8 in 10 samples lie inside the 80% band (light, the dark part included), half inside the 50% band (dark), and the line is the median.'))}
                    </p>
                    <p className="model-gives-source">{i18n.t('A forecast from Chap’s demo server: simulated weekly dengue cases in one province of Laos.')}</p>
                </div>
                <div className="model-gives-methods">
                    <p className={step >= 2 ? 'model-gives-methods-title' : 'model-gives-methods-title reveal-hidden'}>{i18n.t('How methods make samples')}</p>
                    <Points step={step - 2} items={METHODS.map(method => <>{rich(i18n.t(method))}</>)} />
                </div>
            </div>
        </>
    ),
};
