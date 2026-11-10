import { monthOf, type MonthlyCases } from '@learning-material/data';
import { baselineById, centredDifferences, quantile, type BaselineId, type Quantiles } from './baselines';

/**
 * How one baseline arrives at its forecast for one future month, in numbers a presenter can read out.
 * The forecast is the baseline's own (`baseline.forecast`), so the worked example and the chart always agree;
 * the steps only show where it comes from.
 */
export type Explanation =
    | { kind: 'same-month'; forecast: Quantiles; inputs: MonthlyCases[] }
    | { kind: 'all-months'; forecast: Quantiles; count: number; median: number }
    | { kind: 'persist'; forecast: Quantiles; last: MonthlyCases; monthsAhead: number; count: number }
    | {
          kind: 'shift';
          forecast: Quantiles;
          last: MonthlyCases;
          monthsAhead: number;
          /** Each earlier year: cases in the starting month and in the target month, and how much they changed. */
          changes: { from: MonthlyCases; to: MonthlyCases; ratio: number }[];
          middleRatio: number;
      };

const ratio = (from: number, to: number) => (to + 1) / (from + 1);

/**
 * `period` must be after the training data. For seasonal shift persistence the worked example needs at least two
 * earlier years with the same pair of months; otherwise it returns null (Chap then falls back to nearby months).
 */
export const explainForecast = (id: BaselineId, training: MonthlyCases[], period: string): Explanation | null => {
    const last = training[training.length - 1];
    const ahead = (Number(period.slice(0, 4)) - Number(last.period.slice(0, 4))) * 12 + monthOf(period) - monthOf(last.period);
    if (ahead < 1) return null;
    const future = Array.from({ length: ahead }, (_, index) => {
        const month = monthOf(last.period) + index + 1;
        const year = Number(last.period.slice(0, 4)) + Math.floor((month - 1) / 12);
        return `${year}${String(((month - 1) % 12) + 1).padStart(2, '0')}`;
    });
    const forecast = baselineById(id).forecast(training, future)[ahead - 1];
    const values = training.map(point => point.value);

    switch (id) {
        case 'seasonal_median': {
            const inputs = training.filter(point => monthOf(point.period) === monthOf(period));
            return inputs.length ? { kind: 'same-month', forecast, inputs } : null;
        }
        case 'global_median':
            return { kind: 'all-months', forecast, count: values.length, median: quantile(values, 0.5) };
        case 'persistence':
            return { kind: 'persist', forecast, last, monthsAhead: ahead, count: centredDifferences(training, Math.min(ahead, 12, training.length - 1)).length };
        case 'seasonal_shift_persistence': {
            if (ahead > 12) return null;
            const changes = training.flatMap((to, index) => {
                const from = training[index - ahead];
                return from && monthOf(to.period) === monthOf(period) ? [{ from, to, ratio: ratio(from.value, to.value) }] : [];
            });
            if (changes.length < 2) return null;
            return { kind: 'shift', forecast, last, monthsAhead: ahead, changes, middleRatio: quantile(changes.map(item => item.ratio), 0.5) };
        }
    }
};
