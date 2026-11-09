import { DEFAULT_DHIS2_CALENDAR, getNextPeriodIds } from '@chap-blocks/core';
import { observationsFromSeries, seriesFromDataset, type CaseSeries, type PresentationDataset } from './format';

/** Monthly period ids after `periodId`, e.g. `nextMonths('202412', 2)` → `['202501', '202502']`. */
export const nextMonths = (periodId: string, count: number) => {
    // One step at a time: for more than a year of steps, getNextPeriodIds starts at periodId itself.
    const periods: string[] = [];
    let current = periodId;
    for (let index = 0; index < count; index += 1) {
        [current] = getNextPeriodIds({ periodId: current, count: 1, calendar: DEFAULT_DHIS2_CALENDAR });
        periods.push(current);
    }
    return periods;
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
 * May, slow growth, a large outbreak in 2024 and some noise. Not real data.
 */
const buildDistrict = (): CaseSeries => {
    const random = seeded(2024);
    const periods = nextMonths('201912', 72);
    const cases = periods.map((period, index) => {
        const year = Number(period.slice(0, 4));
        const season = Math.max(0, Math.cos(((monthOf(period) - 5) / 12) * 2 * Math.PI));
        const level = 40 * (1 + 0.06 * (index / 12));
        const outbreak = year === 2024 ? 1.7 : 1;
        const noise = 0.85 + 0.3 * random();
        return { period, value: Math.round((level + 110 * season ** 2 * outbreak) * noise) };
    });
    return { id: 'green-valley', name: 'Green Valley district', cases };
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
