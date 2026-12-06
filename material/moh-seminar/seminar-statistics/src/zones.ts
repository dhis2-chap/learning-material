import { DISTRICTS, ROWS, SEASON_LEFT_OUT } from './data';
import { RANGE_SHARE } from './more';
import { mean, regressionFit, solve, spread } from './regression';
import { N_ } from '@learning-material/deck/i18n';

// An example for the part on counts: the districts grouped into five zones, so that the same model meets small and
// large numbers of cases. The zones are made for this example from where the districts lie; they are not an official
// division of Malawi. A zone's cases in a season are the sum of the cases of its districts in each district's own peak
// month, and its population the sum of theirs (worked back from cases and incidence, as in more.ts).

export const ZONES = [
    { name: N_('Lower Shire'), districts: ['Chikwawa', 'Nsanje'] },
    { name: N_('North'), districts: ['Chitipa', 'Karonga', 'Rumphi', 'Mzimba', 'Nkhata Bay'] },
    { name: N_('Lakeshore'), districts: ['Nkhotakota', 'Salima', 'Mangochi', 'Balaka', 'Machinga'] },
    { name: N_('South highlands'), districts: ['Zomba', 'Chiradzulu', 'Blantyre', 'Thyolo', 'Mulanje', 'Phalombe', 'Mwanza', 'Neno'] },
    { name: N_('Central'), districts: ['Kasungu', 'Ntchisi', 'Dowa', 'Mchinji', 'Lilongwe', 'Dedza', 'Ntcheu'] },
];
/** Districts of the data that no zone has, or that a zone names twice: empty when the zones cover the country once. */
export const ZONE_GAPS = [...DISTRICTS, ...ZONES.flatMap(zone => zone.districts)].filter((district, _, all) => all.filter(item => item === district).length !== 2);

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const seasons = [...new Set(ROWS.map(row => row.season))].filter(season => season !== SEASON_LEFT_OUT).sort((a, b) => a - b);

/** One point for each zone and season. */
export const ZONE_POINTS = ZONES.flatMap((zone, at) => seasons.map((season) => {
    const rows = ROWS.filter(row => row.season === season && zone.districts.includes(row.district));
    const population = sum(rows.map(row => (row.cases / row.peak) * 1000));
    const cases = sum(rows.map(row => row.cases));
    return { zone: at, season, cases, population, incidence: (cases / population) * 1000, temperature: mean(rows.map(row => row.t1)) };
}));
type Point = (typeof ZONE_POINTS)[number];
const centre = mean(ZONE_POINTS.map(point => point.temperature));
const columns = (point: Point) => [...ZONES.map((_, at) => (point.zone === at ? 1 : 0)), point.temperature - centre];

/**
 * Poisson regression with a log link and the population as offset, a level for each zone and one effect of the
 * temperature, fitted by Newton's method: cases = population × exp(level of the zone + b × temperature).
 */
export const zonePoisson = (train: Point[]) => {
    const size = ZONES.length + 1;
    const rate = Math.log(sum(train.map(point => point.cases)) / sum(train.map(point => point.population)));
    let weights = [...ZONES.map(() => rate), 0];
    const expected = (point: Point, at = weights) => point.population * Math.exp(sum(columns(point).map((value, index) => value * at[index])));
    for (let step = 0; step < 100; step += 1) {
        const gradient = Array.from({ length: size }, () => 0);
        const curvature = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
        for (const point of train) {
            const x = columns(point);
            const mu = expected(point);
            x.forEach((value, row) => {
                gradient[row] += (point.cases - mu) * value;
                x.forEach((other, column) => { curvature[row][column] += mu * value * other; });
            });
        }
        const change = solve(curvature, gradient);
        weights = weights.map((value, index) => value + change[index]);
        if (sum(change.map(Math.abs)) < 1e-12) break;
    }
    const fitted = weights;
    return { perDegree: Math.exp(fitted[size - 1]) - 1, predict: (point: Point) => expected(point, fitted) };
};
/** Linear regression on the cases, with a level for each zone and one effect of the temperature. */
const zoneLinear = (train: Point[]) => {
    const row = (point: Point) => columns(point).slice(1);
    const model = regressionFit(train.map(row), train.map(point => point.cases));
    return { predict: (point: Point) => model([row(point)])[0] };
};

const Z = 1.2816;
const rootMeanSquare = (values: number[], parameters: number) => Math.sqrt(sum(values.map(value => value ** 2)) / (values.length - parameters));
const PARAMETERS = ZONES.length + 1;

/** Poisson regression on all the points: what it expects for each, and how far off it is. */
export const ZONE_POISSON = zonePoisson(ZONE_POINTS);
export const ZONE_FIT = ZONE_POINTS.map(point => ({ ...point, expected: ZONE_POISSON.predict(point), error: point.cases - ZONE_POISSON.predict(point) }));
/** The relative spread of the errors: the half-width of a range that grows with the expected cases is this times the expected cases. */
export const ZONE_RELATIVE_SPREAD = rootMeanSquare(ZONE_FIT.map(point => point.error / point.expected), PARAMETERS);
/** One spread for all the points, from linear regression on the cases. */
export const ZONE_ONE_SPREAD = (() => {
    const linear = zoneLinear(ZONE_POINTS);
    return rootMeanSquare(ZONE_POINTS.map(point => point.cases - linear.predict(point)), PARAMETERS);
})();
export const ZONE_Z = Z;

/** Three ranges for the share of the outcomes in RANGE_SHARE, each from a model fitted without the season it predicts. */
const unseen = seasons.flatMap((season) => {
    const train = ZONE_POINTS.filter(point => point.season !== season);
    const [poisson, linear] = [zonePoisson(train), zoneLinear(train)];
    const oneSpread = rootMeanSquare(train.map(point => point.cases - linear.predict(point)), PARAMETERS);
    const relative = rootMeanSquare(train.map(point => (point.cases - poisson.predict(point)) / poisson.predict(point)), PARAMETERS);
    return ZONE_POINTS.filter(point => point.season === season).map((point) => {
        const expected = poisson.predict(point);
        return {
            zone: point.zone,
            oneSpread: Math.abs(point.cases - linear.predict(point)) <= Z * oneSpread,
            poisson: Math.abs(point.cases - expected) <= Z * Math.sqrt(expected),
            growing: Math.abs(point.cases - expected) <= Z * relative * expected,
        };
    });
});
const insideOf = (rows: typeof unseen) => ({ seasons: rows.length, oneSpread: rows.filter(row => row.oneSpread).length, poisson: rows.filter(row => row.poisson).length, growing: rows.filter(row => row.growing).length });

/** Each zone: its level, the spread of its errors, and how many unseen seasons fall inside each of the three ranges. */
export const ZONE_SUMMARY = ZONES.map((zone, at) => {
    const points = ZONE_FIT.filter(point => point.zone === at);
    return {
        name: zone.name,
        districts: zone.districts.length,
        cases: mean(points.map(point => point.cases)),
        caseSpread: spread(points.map(point => point.cases)),
        incidence: mean(points.map(point => point.incidence)),
        expected: mean(points.map(point => point.expected)),
        errorSpread: spread(points.map(point => point.error)),
        inside: insideOf(unseen.filter(row => row.zone === at)),
    };
});
export const ZONE_INSIDE = insideOf(unseen);
export const ZONE_SEASONS = seasons.length;
export const ZONE_SHARE = RANGE_SHARE;
