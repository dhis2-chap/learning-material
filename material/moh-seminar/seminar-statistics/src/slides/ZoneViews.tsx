import type { ReactNode } from 'react';
import { count, one, percent, SEASON_LEFT_OUT, SEASONS, thousands } from '../data';
import { ZONE_FIT, ZONE_INSIDE, ZONE_ONE_SPREAD, ZONE_POINTS, ZONE_POISSON, ZONE_RELATIVE_SPREAD, ZONE_SEASONS, ZONE_SHARE, ZONE_SUMMARY, ZONE_Z, ZONES } from '../zones';
import { Plot } from './Plot';
import { Metric } from './StatViews';
import './plot.css';

// The example with five zones in the part on counts: the cases of each zone, the errors of Poisson regression against
// what it expects, and three ranges judged on unseen seasons.

const SHARE = percent(ZONE_SHARE);
const DISTRICT_COUNT = ZONES.reduce((total, zone) => total + zone.districts.length, 0);
const [smallest, largest] = [ZONE_SUMMARY[0], ZONE_SUMMARY[ZONE_SUMMARY.length - 1]];
const roundUp = (value: number, step: number) => Math.ceil(value / step) * step;

const ZoneView = ({ plot, legend, children }: { plot: ReactNode; legend?: ReactNode; children: ReactNode }) => (
    <div className="split split-wide stat-view">
        <div className="split-main">
            {plot}
            {legend && <p className="legend-line">{legend}</p>}
        </div>
        <div className="metric-column">
            {children}
            <p className="muted">Malawi, {DISTRICT_COUNT} districts grouped into {ZONES.length} zones for this example, seasons {SEASONS.first} to {SEASONS.last} without {SEASON_LEFT_OUT}. The cases of a zone are those of its districts, each in its own peak month. Cases: Elling et al. (2025). Temperature: ERA5-Land.</p>
        </div>
    </div>
);

/** The cases of each zone in the peak month, one point for each season: the larger the zone, the wider its points lie. */
export const ZoneCases = () => (
    <ZoneView
        plot={(
            <Plot x={[-0.5, ZONES.length - 0.5]} y={[0, roundUp(Math.max(...ZONE_POINTS.map(point => point.cases)) / 1000, 50)]} xTicks={ZONES.map((_, at) => at)} xTick={at => ZONES[at].name}
                xLabel="Zone, from the fewest cases to the most" yLabel="Cases in the peak month, thousands" label="The cases of each of the five zones in the peak month of each season"
                marks={[{ kind: 'points', className: 'stat-week-strong', radius: 7, data: ZONE_POINTS.map(point => ({ x: point.zone, y: point.cases / 1000 })) }]} />
        )}
        legend={<span><span className="key key-week" /> one season in one zone</span>}
    >
        <Metric value={`${thousands(smallest.cases)} ± ${thousands(smallest.caseSpread)}`} label={`cases in ${smallest.name}, the zone with the fewest`} />
        <Metric value={`${thousands(largest.cases)} ± ${thousands(largest.caseSpread)}`} label={`in ${largest.name}, the zone with the most`}>
            <p>The spread is the standard deviation over {ZONE_SEASONS} seasons. The incidence is much the same in all the zones, {Math.round(Math.min(...ZONE_SUMMARY.map(zone => zone.incidence)))} to {Math.round(Math.max(...ZONE_SUMMARY.map(zone => zone.incidence)))} cases per 1,000. The zones differ in how many people live there.</p>
        </Metric>
    </ZoneView>
);

/** The errors of Poisson regression against the cases it expects, with a range of one width and a range that grows. */
export const ZoneErrors = () => {
    const reach = roundUp(Math.max(...ZONE_FIT.map(point => point.expected)) / 1000, 50);
    const high = roundUp(Math.max(...ZONE_FIT.map(point => Math.abs(point.error))) / 1000, 50);
    const fixed = (ZONE_Z * ZONE_ONE_SPREAD) / 1000;
    return (
        <ZoneView
            plot={(
                <Plot x={[0, reach]} y={[-high, high]} xLabel="Expected cases, thousands" yLabel="Reported minus expected, thousands" label="The error of Poisson regression for each zone and season against the cases it expects"
                    marks={[
                        { kind: 'band', className: 'stat-range', data: [0, reach].map(value => ({ x: value, low: -ZONE_Z * ZONE_RELATIVE_SPREAD * value, high: ZONE_Z * ZONE_RELATIVE_SPREAD * value })) },
                        { kind: 'curve', className: 'stat-range-line', data: [{ x: 0, y: fixed }, { x: reach, y: fixed }] },
                        { kind: 'curve', className: 'stat-range-line', data: [{ x: 0, y: -fixed }, { x: reach, y: -fixed }] },
                        { kind: 'points', className: 'stat-week-strong', radius: 6, data: ZONE_FIT.map(point => ({ x: point.expected / 1000, y: point.error / 1000 })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> one season in one zone</span>
                    <span><span className="key key-range" /> a {SHARE} range that grows with the expected cases</span>
                    <span><span className="key key-range-line" /> a {SHARE} range of one width</span>
                </>
            )}
        >
            <Metric value={`±${thousands(smallest.errorSpread)} to ±${thousands(largest.errorSpread)}`} label={`cases: the spread of the errors, from ${smallest.name} to ${largest.name}`} />
            <Metric value={`±${count(Math.sqrt(smallest.expected))} to ±${count(Math.sqrt(largest.expected))}`} label="cases: the spread the Poisson distribution gives for the same zones">
                <p>The model has a level for each zone and one effect of the temperature: +{percent(ZONE_POISSON.perDegree)} cases for each degree. The range that grows is ±{percent(ZONE_Z * ZONE_RELATIVE_SPREAD)} of the expected cases.</p>
            </Metric>
        </ZoneView>
    );
};

/** Three ranges judged on unseen seasons: how many seasons of each zone fall inside. */
export const ZoneRanges = () => (
    <div className="stat-view">
        <table className="stat-table">
            <thead><tr><th>Zone</th><th>Mean cases</th><th>One width for all</th><th>Poisson</th><th>Grows with the expected cases</th></tr></thead>
            <tbody>
                {ZONE_SUMMARY.map(zone => (
                    <tr key={zone.name}><td><strong>{zone.name}</strong></td><td>{thousands(zone.cases)}</td><td>{zone.inside.oneSpread} of {zone.inside.seasons}</td><td>{zone.inside.poisson} of {zone.inside.seasons}</td><td>{zone.inside.growing} of {zone.inside.seasons}</td></tr>
                ))}
                <tr><td><strong>All zones</strong></td><td /><td>{ZONE_INSIDE.oneSpread} of {ZONE_INSIDE.seasons}</td><td>{ZONE_INSIDE.poisson} of {ZONE_INSIDE.seasons}</td><td>{ZONE_INSIDE.growing} of {ZONE_INSIDE.seasons}</td></tr>
            </tbody>
        </table>
        <div className="stat-pair">
            <Metric label={`${SHARE} of ${ZONE_SEASONS} seasons is ${one(ZONE_SHARE * ZONE_SEASONS)}, and of ${ZONE_INSIDE.seasons} it is ${Math.round(ZONE_SHARE * ZONE_INSIDE.seasons)}`}>
                <p>Each season is judged with models fitted without it. One width for all is linear regression on the cases; the two others are around Poisson regression.</p>
            </Metric>
            <Metric label="The total hides the zones">
                <p>One width for all holds as many seasons in total as the range that grows, but it is too wide for the small zones and too narrow for {largest.name}.</p>
            </Metric>
        </div>
    </div>
);
