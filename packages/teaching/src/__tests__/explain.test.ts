import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, nextMonths } from '@learning-material/data';
import { BASELINES, quantile } from '../baselines';
import { explainForecast } from '../explain';

const training = SYNTHETIC_DISTRICT.cases;
const months = nextMonths(training[training.length - 1].period, 6);

describe('worked examples of the baselines', () => {
    it('explain every baseline for each of the next six months', () => {
        for (const baseline of BASELINES) for (const period of months) expect(explainForecast(baseline.id, training, period), `${baseline.id} ${period}`).not.toBeNull();
    });

    it('arrive at the same middle value the baseline forecasts', () => {
        for (const period of months) {
            const same = explainForecast('seasonal_median', training, period)!;
            if (same.kind !== 'same-month') throw new Error(same.kind);
            expect(quantile(same.inputs.map(point => point.value), 0.5)).toBeCloseTo(same.forecast.median);

            const shift = explainForecast('seasonal_shift_persistence', training, period)!;
            if (shift.kind !== 'shift') throw new Error(shift.kind);
            expect((shift.last.value + 1) * shift.middleRatio - 1).toBeCloseTo(shift.forecast.median);
            expect(shift.changes.every(change => change.to.period.slice(4) === period.slice(4))).toBe(true);

            const all = explainForecast('global_median', training, period)!;
            if (all.kind !== 'all-months') throw new Error(all.kind);
            expect(all.median).toBeCloseTo(all.forecast.median);
        }
    });

    it('refuse a month that is not in the future', () => {
        expect(explainForecast('seasonal_median', training, training[10].period)).toBeNull();
    });
});
