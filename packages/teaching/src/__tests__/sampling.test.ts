import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, nextMonths, type MonthlyCases } from '@learning-material/data';
import { N_SAMPLES, baselineById, evenSamples, quantile } from '../baselines';
import EVEN_SAMPLES from './even-samples.json';
import { sampleSteps, shiftRatio } from '../sampling';

/** Three years where every month has the value of its month number times 10. */
const yearly = (): MonthlyCases[] => nextMonths('201912', 36).map(period => ({ period, value: Number(period.slice(4, 6)) * 10 }));

describe('even samples', () => {
    it('gives exactly what chap-core\'s even_samples gives', () => {
        // Computed with even_samples in chap_core/models/builtin/empirical.py.
        for (const { values, samples } of EVEN_SAMPLES) expect(evenSamples(values)).toEqual(samples);
    });

    it('repeats the values without making up new ones, with the exact median in the middle', () => {
        const samples = evenSamples([5, 1, 3]);
        expect(samples).toHaveLength(N_SAMPLES);
        expect(samples).toEqual([...samples].sort((a, b) => a - b));
        expect(new Set(samples)).toEqual(new Set([1, 3, 5]));
        expect(samples[(N_SAMPLES - 1) / 2]).toBe(3);
        expect(evenSamples([4, 2])[(N_SAMPLES - 1) / 2]).toBe(3);
    });
});

describe('sample steps', () => {
    it('collects the same jump in every earlier year', () => {
        const steps = sampleSteps(yearly(), 2)!;
        expect(steps.last).toEqual({ period: '202212', value: 120 });
        expect(steps.target).toBe('202302');
        // December to February exists in 2021 and 2022 (2020 has no December before it).
        expect(steps.changes.map(change => [change.from.period, change.to.period])).toEqual([
            ['202012', '202102'],
            ['202112', '202202'],
        ]);
        expect(steps.changes[0].ratio).toBe(shiftRatio(120, 20));
        expect(steps.samples.every(sample => Math.abs(sample - 20) < 1e-9)).toBe(true);
        expect(steps.band).toEqual({ low: 20, median: 20, high: 20 });
    });

    it('gives nothing when the jump was seen fewer than twice', () => {
        expect(sampleSteps(yearly().slice(0, 14), 1)).toBeNull();
        expect(sampleSteps(yearly(), 13)).toBeNull();
    });

    it('scales the last value by each ratio sample and agrees with the baseline forecast', () => {
        const training = SYNTHETIC_DISTRICT.cases.slice(0, 65);
        for (const horizon of [1, 2, 3]) {
            const steps = sampleSteps(training, horizon)!;
            expect(steps.changes).toHaveLength(5);
            expect(steps.samples).toHaveLength(N_SAMPLES);
            expect(steps.samples).toEqual([...steps.samples].sort((a, b) => a - b));
            steps.samples.forEach((sample, index) => {
                expect(sample).toBeCloseTo(Math.max((steps.last.value + 1) * steps.ratioSamples[index] - 1, 0));
            });
            expect(steps.band.median).toBeCloseTo((steps.last.value + 1) * quantile(steps.changes.map(change => change.ratio), 0.5) - 1);
            const forecast = baselineById('seasonal_shift_persistence').forecast(training, nextMonths(steps.last.period, horizon))[horizon - 1];
            expect(steps.band.median).toBeCloseTo(forecast.median);
            // The demo and the baseline read the band off the same samples.
            expect(steps.band.low).toBeCloseTo(forecast.quantile_low);
            expect(steps.band.high).toBeCloseTo(forecast.quantile_high);
            expect(steps.samples.every(sample => steps.changes.some(change => Math.abs(sample - Math.max((steps.last.value + 1) * change.ratio - 1, 0)) < 1e-9))).toBe(true);
        }
    });

    it('never goes below zero', () => {
        const steps = sampleSteps([...yearly().slice(0, 35), { period: '202212', value: 0 }], 1)!;
        expect(Math.min(...steps.samples)).toBeGreaterThanOrEqual(0);
    });
});
