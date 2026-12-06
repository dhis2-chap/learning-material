import type { ReactNode } from 'react';
import { i18n } from '@learning-material/deck';
import { Plot, type Mark } from '@learning-material/seminar-statistics/plot';
import {
    CLIMATE_PREDICTIONS, CLIMATE_SCORES, count, DISTRICTS, ERROR_CORRELATION, ERROR_CORRELATION_WITHIN, ERRORS, EXAMPLE, EXAMPLE_DISTRICT, EXAMPLE_SERIES, FOLDS, LEVELS_SCORES, PERIODS, POINTS, REFERENCES, ROWS, SPLIT_YEAR, THREE_MONTHS_OLD,
    two, YEARS,
} from '../series';
import './series.css';

// The pictures of the first part: every district and month as one point, linear regression on all of them, and what
// happens to its validation. All on the data saved with this deck.

const FIRST_YEAR = Number(PERIODS[0].slice(0, 4));
const LAST_YEAR = YEARS[YEARS.length - 1];
const roundUp = (value: number, step: number) => Math.ceil(value / step) * step;
const scoreOf = (scores: typeof CLIMATE_SCORES, key: string) => scores.schemes.find(scheme => scheme.key === key)!.r2;

const Metric = ({ value, label, children }: { value?: ReactNode; label: ReactNode; children?: ReactNode }) => (
    <div className="metric">
        {value !== undefined && <span className="metric-value">{value}</span>}
        <span className="metric-label">{label}</span>
        {children}
    </div>
);

const View = ({ plot, legend, children }: { plot: ReactNode; legend: ReactNode; children: ReactNode }) => (
    <div className="split split-wide stat-view">
        <div className="split-main">
            {plot}
            <p className="legend-line">{legend}</p>
        </div>
        <div className="metric-column">
            {children}
            <p className="muted">{i18n.t('Malawi, {{districts}} districts, monthly, {{first}} to {{last}}. Cases: Elling et al. (2025). Rainfall: CHIRPS v3. Temperature: ERA5-Land.', { districts: DISTRICTS.length, first: FIRST_YEAR, last: LAST_YEAR })}</p>
        </div>
    </div>
);

/** One district month by month: the series the points come from. */
export const DistrictSeries = () => (
    <View
        plot={(
            <Plot x={[FIRST_YEAR, LAST_YEAR + 1]} y={[0, roundUp(Math.max(...EXAMPLE_SERIES.map(item => item.incidence)), 20)]} xTicks={YEARS.filter(year => (year - FIRST_YEAR) % 3 === 1)}
                xLabel={i18n.t('Year')} yLabel={i18n.t('Cases per 1,000 people')} label={i18n.t('The monthly incidence in {{district}} district, {{first}} to {{last}}', { district: EXAMPLE_DISTRICT, first: FIRST_YEAR, last: LAST_YEAR })}
                marks={[{ kind: 'curve', className: 'stat-cases-line', data: EXAMPLE_SERIES.map(item => ({ x: item.year, y: item.incidence })) }]} />
        )}
        legend={<span><span className="key key-week" /> {i18n.t('the incidence of each month in {{district}} district', { district: EXAMPLE_DISTRICT })}</span>}
    >
        <Metric value={count(POINTS)} label={i18n.t('points: {{districts}} districts times {{months}} months', { districts: DISTRICTS.length, months: YEARS.length * 12 })} />
        <Metric label={i18n.t('Each point is one district in one month')}>
            <p>{i18n.t('Its incidence, with the rainfall and the temperature of the three months before. The first year is only used as the months before.')}</p>
        </Metric>
    </View>
);

/** The regression on rainfall and temperature: what it predicts against what was reported, for every point. */
export const ClimateFit = () => {
    const reach = roundUp(Math.max(...ROWS.map(row => row.incidence)), 20);
    return (
        <View
            plot={(
                <Plot x={[0, reach]} y={[0, reach]} xLabel={i18n.t('Predicted, cases per 1,000')} yLabel={i18n.t('Reported, cases per 1,000')} label={i18n.t('What linear regression on rainfall and temperature predicts for each district and month, against what was reported')}
                    marks={[
                        { kind: 'points', className: 'series-cloud', radius: 3, data: ROWS.map((row, index) => ({ x: CLIMATE_PREDICTIONS[index], y: row.incidence })) },
                        { kind: 'curve', className: 'series-diagonal', data: [{ x: 0, y: 0 }, { x: reach, y: reach }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> {i18n.t('one district in one month')}</span>
                    <span><span className="key key-diagonal" /> {i18n.t('where the points would lie if the predictions were right')}</span>
                </>
            )}
        >
            <Metric value={two(scoreOf(CLIMATE_SCORES, 'years'))} label={i18n.t('R squared on years not used in training')} />
            <Metric value={two(CLIMATE_SCORES.trained)} label={i18n.t('R squared on the training data')}>
                <p>{i18n.t('Six covariates and {{points}} points: the training data and unseen years give nearly the same.', { points: count(POINTS) })}</p>
            </Metric>
        </View>
    );
};

/** The errors of that regression in one district, month by month: they stay on one side for a long time. */
export const ErrorsInTime = () => {
    const series = ERRORS[EXAMPLE];
    const reach = roundUp(Math.max(...series.map(item => Math.abs(item.error))), 20);
    return (
        <View
            plot={(
                <Plot x={[YEARS[0], LAST_YEAR + 1]} y={[-reach, reach]} xTicks={YEARS.filter(year => (year - YEARS[0]) % 3 === 0)} xLabel={i18n.t('Year')} yLabel={i18n.t('Reported minus predicted, per 1,000')}
                    label={i18n.t('The errors of the regression in {{district}} district, month by month', { district: EXAMPLE_DISTRICT })}
                    marks={[{ kind: 'bars', className: 'stat-bar', data: series.map(item => ({ x: item.year, y: item.error, width: 1 / 12 })) }]} />
            )}
            legend={<span><span className="key key-bar" /> {i18n.t('the error of one month in {{district}} district', { district: EXAMPLE_DISTRICT })}</span>}
        >
            <Metric value={two(ERROR_CORRELATION)} label={i18n.t('the correlation between the error of one month and the next, in the same district')} />
            <Metric value={two(ERROR_CORRELATION_WITHIN)} label={i18n.t('the same, after taking away the average error of each district')}>
                <p>{i18n.t('Linear regression assumes that the errors are independent. Here one error says much about the next, so the points are not separate pieces of evidence.')}</p>
            </Metric>
        </View>
    );
};

/** Bars with a name under each and the value above, shown one at a time. */
const NamedBars = ({ bars, step, label, yLabel, top }: { bars: { name: string; value: number; className: string }[]; step: number; label: string; yLabel: string; top: number }) => {
    const shown = bars.slice(0, step + 1);
    const marks: Mark[] = [
        ...['series-bar', 'series-bar-reference'].map(className => ({ kind: 'bars', className, data: shown.flatMap((bar, at) => (bar.className === className ? [{ x: at, y: bar.value, width: 0.6 }] : [])) } as Mark)),
        { kind: 'labels', className: 'series-bar-label', data: shown.map((bar, at) => ({ x: at, y: bar.value + top * 0.03, text: two(bar.value) })) },
    ];
    return <Plot x={[-0.5, bars.length - 0.5]} y={[0, top]} xTicks={bars.map((_, at) => at)} xTick={at => bars[at].name} xLabel="" yLabel={yLabel} label={label} marks={marks} />;
};

/** The model with levels, validated in four ways: the answer depends on what is held out. */
export const HoldOutWays = ({ step }: { step: number }) => {
    const schemes = LEVELS_SCORES.schemes;
    const at = Math.min(step, schemes.length - 1);
    const names: Record<string, string> = { forward: i18n.t('{{year}} onwards', { year: SPLIT_YEAR }) };
    const legends: Record<string, string> = {
        random: i18n.t('the same model, validated by leaving out {{folds}} random folds of district-months', { folds: FOLDS }),
        years: i18n.t('the same model, validated by leaving out one year at a time, all districts'),
        forward: i18n.t('the same model, validated by leaving out fitted to the years before {{year}}', { year: SPLIT_YEAR }),
        districts: i18n.t('the same model, validated by leaving out one district at a time, all years'),
    };
    return (
        <View
            plot={<NamedBars step={step} top={0.8} yLabel={i18n.t('R squared on the held-out data')} label={i18n.t('R squared of the model with levels for four ways to hold data out')} bars={schemes.map(scheme => ({ name: names[scheme.key] ?? i18n.t(scheme.name), value: scheme.r2, className: 'series-bar' }))} />}
            legend={<span><span className="key key-series-bar" /> {legends[schemes[at].key]}</span>}
        >
            <Metric value={two(LEVELS_SCORES.trained)} label={i18n.t('R squared on the training data')} />
            <Metric label={i18n.t('Why random months score highest')}>
                <p>{i18n.t('The level of a year is learned from the other months of that same year. A year or district that is left out gets the average level, as it would when we predict ahead.')}</p>
            </Metric>
        </View>
    );
};

/** Models and simple references, all judged on the same later years. */
export const AgainstReferences = ({ step }: { step: number }) => (
    <View
        plot={(
            <NamedBars step={step} top={0.8} yLabel={i18n.t('R squared, {{year}} onwards', { year: SPLIT_YEAR })} label={i18n.t('R squared from {{year}} onwards of two regressions and three baseline models', { year: SPLIT_YEAR })}
                bars={REFERENCES.map(item => ({ name: i18n.t(item.name), value: item.r2, className: item.kind === 'model' ? 'series-bar' : 'series-bar-reference' }))} />
        )}
        legend={(
            <>
                <span><span className="key key-series-bar" /> {i18n.t('linear regression, fitted to the years before {{year}}', { year: SPLIT_YEAR })}</span>
                <span><span className="key key-series-reference" /> {i18n.t('a baseline model: a simple rule from the district\'s own earlier incidence')}</span>
            </>
        )}
    >
        <Metric value={two(REFERENCES[REFERENCES.length - 1].r2)} label={i18n.t('R squared of saying: the same as the month before')} />
        <Metric value={two(THREE_MONTHS_OLD)} label={i18n.t('for the same rule when the newest value we have is three months old')}>
            <p>{i18n.t('R squared compares with guessing one mean for all districts, from the years before {{year}}. The baseline models use the reported incidence up to the month they predict; the regressions have seen none since {{lastYear}}.', { year: SPLIT_YEAR, lastYear: SPLIT_YEAR - 1 })}</p>
        </Metric>
    </View>
);
