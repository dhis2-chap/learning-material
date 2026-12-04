import type { ReactNode } from 'react';
import { Plot, type Mark } from '@learning-material/seminar-statistics/plot';
import {
    CLIMATE_PREDICTIONS, CLIMATE_SCORES, count, DISTRICTS, ERROR_CORRELATION, ERROR_CORRELATION_WITHIN, ERRORS, EXAMPLE, EXAMPLE_DISTRICT, EXAMPLE_SERIES, LEVELS_SCORES, PERIODS, POINTS, REFERENCES, ROWS, SPLIT_YEAR, THREE_MONTHS_OLD,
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
            <p className="muted">Malawi, {DISTRICTS.length} districts, monthly, {FIRST_YEAR} to {LAST_YEAR}. Cases: Elling et al. (2025). Rainfall: CHIRPS v3. Temperature: ERA5-Land.</p>
        </div>
    </div>
);

/** One district month by month: the series the points come from. */
export const DistrictSeries = () => (
    <View
        plot={(
            <Plot x={[FIRST_YEAR, LAST_YEAR + 1]} y={[0, roundUp(Math.max(...EXAMPLE_SERIES.map(item => item.incidence)), 20)]} xTicks={YEARS.filter(year => (year - FIRST_YEAR) % 3 === 1)}
                xLabel="Year" yLabel="Cases per 1,000 people" label={`The monthly incidence in ${EXAMPLE_DISTRICT} district, ${FIRST_YEAR} to ${LAST_YEAR}`}
                marks={[{ kind: 'curve', className: 'stat-cases-line', data: EXAMPLE_SERIES.map(item => ({ x: item.year, y: item.incidence })) }]} />
        )}
        legend={<span><span className="key key-week" /> the incidence of each month in {EXAMPLE_DISTRICT} district</span>}
    >
        <Metric value={count(POINTS)} label={`points: ${DISTRICTS.length} districts times ${YEARS.length * 12} months`} />
        <Metric label="Each point is one district in one month">
            <p>Its incidence, with the rainfall and the temperature of the three months before. The first year is only used as the months before.</p>
        </Metric>
    </View>
);

/** The regression on rainfall and temperature: what it predicts against what was reported, for every point. */
export const ClimateFit = () => {
    const reach = roundUp(Math.max(...ROWS.map(row => row.incidence)), 20);
    return (
        <View
            plot={(
                <Plot x={[0, reach]} y={[0, reach]} xLabel="Predicted, cases per 1,000" yLabel="Reported, cases per 1,000" label="What linear regression on rainfall and temperature predicts for each district and month, against what was reported"
                    marks={[
                        { kind: 'points', className: 'series-cloud', radius: 3, data: ROWS.map((row, index) => ({ x: CLIMATE_PREDICTIONS[index], y: row.incidence })) },
                        { kind: 'curve', className: 'series-diagonal', data: [{ x: 0, y: 0 }, { x: reach, y: reach }] },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> one district in one month</span>
                    <span><span className="key key-diagonal" /> where the points would lie if the predictions were right</span>
                </>
            )}
        >
            <Metric value={two(scoreOf(CLIMATE_SCORES, 'years'))} label="R squared on years not used in training" />
            <Metric value={two(CLIMATE_SCORES.trained)} label="R squared on the training data">
                <p>Six covariates and {count(POINTS)} points: the training data and unseen years give nearly the same.</p>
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
                <Plot x={[YEARS[0], LAST_YEAR + 1]} y={[-reach, reach]} xTicks={YEARS.filter(year => (year - YEARS[0]) % 3 === 0)} xLabel="Year" yLabel="Reported minus predicted, per 1,000"
                    label={`The errors of the regression in ${EXAMPLE_DISTRICT} district, month by month`}
                    marks={[{ kind: 'bars', className: 'stat-bar', data: series.map(item => ({ x: item.year, y: item.error, width: 1 / 12 })) }]} />
            )}
            legend={<span><span className="key key-bar" /> the error of one month in {EXAMPLE_DISTRICT} district</span>}
        >
            <Metric value={two(ERROR_CORRELATION)} label="the correlation between the error of one month and the next, in the same district" />
            <Metric value={two(ERROR_CORRELATION_WITHIN)} label="the same, after taking away the average error of each district">
                <p>Linear regression assumes that the errors are independent. Here one error says much about the next, so the points are not separate pieces of evidence.</p>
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
    return (
        <View
            plot={<NamedBars step={step} top={0.8} yLabel="R squared on the held-out data" label="R squared of the model with levels for four ways to hold data out" bars={schemes.map(scheme => ({ name: scheme.name, value: scheme.r2, className: 'series-bar' }))} />}
            legend={<span><span className="key key-series-bar" /> the same model, validated by leaving out {schemes[at].detail}</span>}
        >
            <Metric value={two(LEVELS_SCORES.trained)} label="R squared on the training data" />
            <Metric label="Why random months score highest">
                <p>The level of a year is learned from the other months of that same year. A year or district that is left out gets the average level, as it would when we predict ahead.</p>
            </Metric>
        </View>
    );
};

/** Models and simple references, all judged on the same later years. */
export const AgainstReferences = ({ step }: { step: number }) => (
    <View
        plot={(
            <NamedBars step={step} top={0.8} yLabel={`R squared, ${SPLIT_YEAR} onwards`} label={`R squared from ${SPLIT_YEAR} onwards of two regressions and three baseline models`}
                bars={REFERENCES.map(item => ({ name: item.name, value: item.r2, className: item.kind === 'model' ? 'series-bar' : 'series-bar-reference' }))} />
        )}
        legend={(
            <>
                <span><span className="key key-series-bar" /> linear regression, fitted to the years before {SPLIT_YEAR}</span>
                <span><span className="key key-series-reference" /> a baseline model: a simple rule from the district's own earlier incidence</span>
            </>
        )}
    >
        <Metric value={two(REFERENCES[REFERENCES.length - 1].r2)} label="R squared of saying: the same as the month before" />
        <Metric value={two(THREE_MONTHS_OLD)} label="for the same rule when the newest value we have is three months old">
            <p>R squared compares with guessing one mean for all districts, from the years before {SPLIT_YEAR}. The baseline models use the reported incidence up to the month they predict; the regressions have seen none since {SPLIT_YEAR - 1}.</p>
        </Metric>
    </View>
);
