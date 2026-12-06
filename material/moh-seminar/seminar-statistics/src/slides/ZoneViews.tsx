import type { ReactNode } from 'react';
import { i18n } from '@learning-material/deck';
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
            <p className="muted">{i18n.t('Malawi, {{districts}} districts grouped into {{zones}} zones for this example, seasons {{first}} to {{last}} without {{leftOut}}. The cases of a zone are those of its districts, each in its own peak month. Cases: Elling et al. (2025). Temperature: ERA5-Land.', { districts: DISTRICT_COUNT, zones: ZONES.length, first: SEASONS.first, last: SEASONS.last, leftOut: SEASON_LEFT_OUT })}</p>
        </div>
    </div>
);

/** The cases of each zone in the peak month, one point for each season: the larger the zone, the wider its points lie. */
export const ZoneCases = () => (
    <ZoneView
        plot={(
            <Plot x={[-0.5, ZONES.length - 0.5]} y={[0, roundUp(Math.max(...ZONE_POINTS.map(point => point.cases)) / 1000, 50)]} xTicks={ZONES.map((_, at) => at)} xTick={at => i18n.t(ZONES[at].name)}
                xLabel={i18n.t('Zone, from the fewest cases to the most')} yLabel={i18n.t('Cases in the peak month, thousands')} label={i18n.t('The cases of each of the five zones in the peak month of each season')}
                marks={[{ kind: 'points', className: 'stat-week-strong', radius: 7, data: ZONE_POINTS.map(point => ({ x: point.zone, y: point.cases / 1000 })) }]} />
        )}
        legend={<span><span className="key key-week" /> {i18n.t('one season in one zone')}</span>}
    >
        <Metric value={`${thousands(smallest.cases)} ± ${thousands(smallest.caseSpread)}`} label={i18n.t('cases in {{zone}}, the zone with the fewest', { zone: i18n.t(smallest.name) })} />
        <Metric value={`${thousands(largest.cases)} ± ${thousands(largest.caseSpread)}`} label={i18n.t('in {{zone}}, the zone with the most', { zone: i18n.t(largest.name) })}>
            <p>{i18n.t('The spread is the standard deviation over {{seasons}} seasons. The incidence is much the same in all the zones, {{lowest}} to {{highest}} cases per 1,000. The zones differ in how many people live there.', { seasons: ZONE_SEASONS, lowest: Math.round(Math.min(...ZONE_SUMMARY.map(zone => zone.incidence))), highest: Math.round(Math.max(...ZONE_SUMMARY.map(zone => zone.incidence))) })}</p>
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
                <Plot x={[0, reach]} y={[-high, high]} xLabel={i18n.t('Expected cases, thousands')} yLabel={i18n.t('Reported minus expected, thousands')} label={i18n.t('The error of Poisson regression for each zone and season against the cases it expects')}
                    marks={[
                        { kind: 'band', className: 'stat-range', data: [0, reach].map(value => ({ x: value, low: -ZONE_Z * ZONE_RELATIVE_SPREAD * value, high: ZONE_Z * ZONE_RELATIVE_SPREAD * value })) },
                        { kind: 'curve', className: 'stat-range-line', data: [{ x: 0, y: fixed }, { x: reach, y: fixed }] },
                        { kind: 'curve', className: 'stat-range-line', data: [{ x: 0, y: -fixed }, { x: reach, y: -fixed }] },
                        { kind: 'points', className: 'stat-week-strong', radius: 6, data: ZONE_FIT.map(point => ({ x: point.expected / 1000, y: point.error / 1000 })) },
                    ]} />
            )}
            legend={(
                <>
                    <span><span className="key key-week" /> {i18n.t('one season in one zone')}</span>
                    <span><span className="key key-range" /> {i18n.t('a {{share}} range that grows with the expected cases', { share: SHARE })}</span>
                    <span><span className="key key-range-line" /> {i18n.t('a {{share}} range of one width', { share: SHARE })}</span>
                </>
            )}
        >
            <Metric value={i18n.t('±{{from}} to ±{{to}}', { from: thousands(smallest.errorSpread), to: thousands(largest.errorSpread) })} label={i18n.t('cases: the spread of the errors, from {{smallest}} to {{largest}}', { smallest: i18n.t(smallest.name), largest: i18n.t(largest.name) })} />
            <Metric value={i18n.t('±{{from}} to ±{{to}}', { from: count(Math.sqrt(smallest.expected)), to: count(Math.sqrt(largest.expected)) })} label={i18n.t('cases: the spread the Poisson distribution gives for the same zones')}>
                <p>{i18n.t('The model has a level for each zone and one effect of the temperature: +{{perDegree}} cases for each degree. The range that grows is ±{{share}} of the expected cases.', { perDegree: percent(ZONE_POISSON.perDegree), share: percent(ZONE_Z * ZONE_RELATIVE_SPREAD) })}</p>
            </Metric>
        </ZoneView>
    );
};

/** Three ranges judged on unseen seasons: how many seasons of each zone fall inside. */
export const ZoneRanges = () => (
    <div className="stat-view">
        <table className="stat-table">
            <thead><tr><th>{i18n.t('Zone')}</th><th>{i18n.t('Mean cases')}</th><th>{i18n.t('One width for all')}</th><th>{i18n.t('Poisson')}</th><th>{i18n.t('Grows with the expected cases')}</th></tr></thead>
            <tbody>
                {ZONE_SUMMARY.map(zone => (
                    <tr key={zone.name}><td><strong>{i18n.t(zone.name)}</strong></td><td>{thousands(zone.cases)}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: zone.inside.oneSpread, seasons: zone.inside.seasons })}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: zone.inside.poisson, seasons: zone.inside.seasons })}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: zone.inside.growing, seasons: zone.inside.seasons })}</td></tr>
                ))}
                <tr><td><strong>{i18n.t('All zones')}</strong></td><td /><td>{i18n.t('{{inside}} of {{seasons}}', { inside: ZONE_INSIDE.oneSpread, seasons: ZONE_INSIDE.seasons })}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: ZONE_INSIDE.poisson, seasons: ZONE_INSIDE.seasons })}</td><td>{i18n.t('{{inside}} of {{seasons}}', { inside: ZONE_INSIDE.growing, seasons: ZONE_INSIDE.seasons })}</td></tr>
            </tbody>
        </table>
        <div className="stat-pair">
            <Metric label={i18n.t('{{share}} of {{seasons}} seasons is {{expected}}, and of {{all}} it is {{expectedAll}}', { share: SHARE, seasons: ZONE_SEASONS, expected: one(ZONE_SHARE * ZONE_SEASONS), all: ZONE_INSIDE.seasons, expectedAll: Math.round(ZONE_SHARE * ZONE_INSIDE.seasons) })}>
                <p>{i18n.t('Each season is judged with models fitted without it. One width for all is linear regression on the cases; the two others are around Poisson regression.')}</p>
            </Metric>
            <Metric label={i18n.t('The total hides the zones')}>
                <p>{i18n.t('One width for all holds as many seasons in total as the range that grows, but it is too wide for the small zones and too narrow for {{zone}}.', { zone: i18n.t(largest.name) })}</p>
            </Metric>
        </div>
    </div>
);
