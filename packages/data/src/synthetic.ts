import { observationsFromSeries, seriesFromDataset, type CaseSeries, type PresentationDataset } from './format';

/**
 * Monthly period ids after `periodId`, e.g. `nextMonths('202412', 2)` → `['202501', '202502']`. Gregorian months
 * only, counted by hand as the Modeling App does (`getNextPeriods` in chap-frontend): chap-blocks' `getNextPeriodIds`
 * builds a labelled period in every calendar for each step, which took about 3 seconds for the synthetic data at
 * page load.
 */
export const nextMonths = (periodId: string, count: number) => {
    if (!/^\d{6}$/.test(periodId)) throw new Error(`Not a monthly period id: ${periodId}`);
    const start = Number(periodId.slice(0, 4)) * 12 + Number(periodId.slice(4, 6)) - 1;
    return Array.from({ length: Math.max(0, count) }, (_, index) => {
        const month = start + index + 1;
        return `${Math.floor(month / 12)}${String((month % 12) + 1).padStart(2, '0')}`;
    });
};

export const monthOf = (periodId: string) => Number(periodId.slice(4, 6));

/** Small seeded generator, so every reload shows the same numbers. */
const seeded = (seed: number) => {
    let state = seed >>> 0;
    return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
};

/**
 * Six years (2020–2025) of made-up monthly malaria-like cases for one district: a rainy-season peak around
 * May, slow growth, a large outbreak in 2024 and some noise. Not real data. The options make other districts the same
 * way.
 */
const buildDistrict = ({ before = '201912', months = 72, outbreakYear = 2024, seed = 2024, id = 'green-valley', name = 'Green Valley district' } = {}): CaseSeries => {
    const random = seeded(seed);
    const periods = nextMonths(before, months);
    const cases = periods.map((period, index) => {
        const year = Number(period.slice(0, 4));
        const season = Math.max(0, Math.cos(((monthOf(period) - 5) / 12) * 2 * Math.PI));
        const level = 40 * (1 + 0.06 * (index / 12));
        const outbreak = year === outbreakYear ? 1.7 : 1;
        const noise = 0.85 + 0.3 * random();
        return { period, value: Math.round((level + 110 * season ** 2 * outbreak) * noise) };
    });
    return { id, name, cases };
};

/** Monthly rainfall in mm that follows the same season, peaking a month before cases. Not real data. */
const buildRainfall = (district: CaseSeries): CaseSeries => {
    const random = seeded(7);
    const cases = district.cases.map(({ period }) => {
        const season = Math.max(0, Math.cos(((monthOf(period) - 4) / 12) * 2 * Math.PI));
        return { period, value: Math.round((20 + 230 * season ** 1.5) * (0.8 + 0.4 * random())) };
    });
    return { ...district, cases };
};

const district = buildDistrict();

/**
 * The bundled example, in the same format as a dataset loaded from Chap Core: one district, monthly
 * `disease_cases` and `rainfall`, 2020–2025.
 */
export const SYNTHETIC_DATASET: PresentationDataset = {
    name: 'Synthetic example: Green Valley',
    periodType: 'month',
    targetColumn: 'disease_cases',
    orgUnits: [{ id: district.id, name: district.name }],
    observations: [...observationsFromSeries(district, 'disease_cases'), ...observationsFromSeries(buildRainfall(district), 'rainfall')],
    source: 'synthetic',
};

/** The cases of the bundled district, as slides draw them. */
export const SYNTHETIC_DISTRICT: CaseSeries = seriesFromDataset(SYNTHETIC_DATASET);

/**
 * Eight years (2018–2025) of made-up cases for another district, built the same way but with its outbreak in 2022:
 * enough years to hold out one for validation and one for test and still train on six. Not real data. The seed was
 * chosen among 1500 districts so that on the train, validation and test slide both years show the same good settings,
 * while the best setting on 2024 is a lucky one outside them that does badly on 2025.
 */
export const SYNTHETIC_DISTRICT_LONG: CaseSeries = buildDistrict({ before: '201712', months: 96, outbreakYear: 2022, seed: 282, id: 'hill-river', name: 'Hill River district' });

interface DistrictShape {
    id: string;
    name: string;
    /** Cases in the quiet months at the start. */
    level: number;
    /** Extra cases at the seasonal peak. */
    peak: number;
    /** Month of the peak. */
    peakMonth: number;
    /** Year with an outbreak, and how much larger its season is. */
    outbreak?: { year: number; factor: number };
    /** People living in the district, the same every month. */
    population: number;
    seed: number;
}

/** A district's cases and its population, for metrics that divide by population (incidence). */
export interface DistrictSeries extends CaseSeries {
    population: number;
}

const buildShape = ({ id, name, level, peak, peakMonth, outbreak, population, seed }: DistrictShape): DistrictSeries => {
    const random = seeded(seed);
    const cases = nextMonths('201912', 72).map((period, index) => {
        const year = Number(period.slice(0, 4));
        const season = Math.max(0, Math.cos(((monthOf(period) - peakMonth) / 12) * 2 * Math.PI));
        const growth = level * (1 + 0.04 * (index / 12));
        const factor = outbreak && outbreak.year === year ? outbreak.factor : 1;
        return { period, value: Math.round((growth + peak * season ** 2 * factor) * (0.8 + 0.4 * random())) };
    });
    return { id, name, cases, population };
};

/**
 * Six made-up districts of one region, for slides that compare districts, such as ranking them by burden. Green
 * Valley is the bundled district itself; the others differ in size, season, outbreak year and population. The
 * populations make case counts and incidence order the districts differently: River Bend has many cases because many
 * people live there, Hill Top few cases but many per person. Not real data.
 */
export const SYNTHETIC_REGION: DistrictSeries[] = [
    { ...SYNTHETIC_DISTRICT, population: 120_000 },
    buildShape({ id: 'river-bend', name: 'River Bend district', level: 70, peak: 160, peakMonth: 5, population: 400_000, seed: 11 }),
    buildShape({ id: 'lakeside', name: 'Lakeside district', level: 30, peak: 120, peakMonth: 6, outbreak: { year: 2025, factor: 2 }, population: 60_000, seed: 12 }),
    buildShape({ id: 'hill-top', name: 'Hill Top district', level: 15, peak: 40, peakMonth: 5, population: 20_000, seed: 13 }),
    buildShape({ id: 'forest-edge', name: 'Forest Edge district', level: 35, peak: 90, peakMonth: 8, population: 80_000, seed: 14 }),
    buildShape({ id: 'dry-plains', name: 'Dry Plains district', level: 50, peak: 25, peakMonth: 4, outbreak: { year: 2024, factor: 3 }, population: 150_000, seed: 15 }),
];
