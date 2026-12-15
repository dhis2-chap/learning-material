import { describe, expect, it } from 'vitest';
import { BASELINES, baselineById, poissonQuantile, quantile } from '../baselines';
import { BACKTEST_HORIZON, TEST_YEARS, backtest, coverage80, meanAbsoluteError, meanBandWidth, roundAxisMax, toResultPlotData } from '../backtest';
import { SYNTHETIC_DISTRICT, nextMonths, type MonthlyCases } from '@learning-material/data';
import { configuredModelName, defaultConfiguration, TEMPLATES, toConfiguredModel } from '../templates';

/** Three years where every month has the value of its month number times 10, plus `extra` per year. */
const yearly = (extra = 0): MonthlyCases[] =>
    nextMonths('201912', 36).map((period, index) => ({
        period,
        value: Number(period.slice(4, 6)) * 10 + Math.floor(index / 12) * extra,
    }));

describe('quantile', () => {
    it('interpolates like numpy', () => {
        expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
        expect(quantile([4, 1, 3, 2], 0.1)).toBeCloseTo(1.3);
        expect(quantile([7], 0.9)).toBe(7);
    });

    it('gives Poisson quantiles', () => {
        expect(poissonQuantile(0, 0.5)).toBe(0);
        expect(poissonQuantile(100, 0.5)).toBe(100);
        expect(poissonQuantile(100, 0.9)).toBe(113);
    });
});

describe('baselines', () => {
    const training = yearly();
    const future = ['202301', '202307'];

    it('global median forecasts one flat value', () => {
        const [january, july] = baselineById('global_median').forecast(training, future);
        expect(january).toEqual(july);
        expect(january.median).toBe(65);
    });

    it('seasonal median uses the same month in earlier years', () => {
        const [january, july] = baselineById('seasonal_median').forecast(training, future);
        expect(january.median).toBe(10);
        expect(july.median).toBe(70);
    });

    it('seasonal shift persistence scales the last value by the usual change', () => {
        // Last value is December (120). January is always (10+1)/(120+1) of December.
        const [january] = baselineById('seasonal_shift_persistence').forecast(training, ['202301']);
        expect(january.median).toBeCloseTo(10);
        // Seven months later July is always (70+1)/(120+1) of December.
        const [, , , , , , july] = baselineById('seasonal_shift_persistence').forecast(training, nextMonths('202212', 7));
        expect(july.median).toBeCloseTo(70);
    });

    it('seasonal shift persistence follows a higher level, the seasonal median does not', () => {
        const rising = [...yearly(), { period: '202301', value: 200 }];
        const [persistence] = baselineById('seasonal_shift_persistence').forecast(rising, ['202302']);
        const [median] = baselineById('seasonal_median').forecast(rising, ['202302']);
        expect(persistence.median).toBeGreaterThan(median.median * 5);
    });

    it('persistence keeps the last value as the median, with a band that widens with the horizon', () => {
        const last = training[training.length - 1].value;
        const [one, two, three] = baselineById('persistence').forecast(training, ['202301', '202302', '202303']);
        expect(one.median).toBeCloseTo(last);
        expect(three.median).toBeCloseTo(last);
        expect(one.quantile_low).toBeLessThan(last);
        expect(one.quantile_high).toBeGreaterThan(last);
        expect(three.quantile_high - three.quantile_low).toBeGreaterThanOrEqual(two.quantile_high - two.quantile_low);
    });

    it('persistence with a single difference has no spread', () => {
        const [forecast] = baselineById('persistence').forecast([{ period: '202201', value: 10 }, { period: '202202', value: 30 }], ['202203']);
        expect(forecast.quantile_low).toBe(30);
        expect(forecast.quantile_high).toBe(30);
    });

    it('every baseline gives ordered, non-negative quantiles on the bundled data', () => {
        for (const baseline of BASELINES) {
            for (const forecast of baseline.forecast(SYNTHETIC_DISTRICT.cases, nextMonths('202512', 6))) {
                const ordered = [forecast.quantile_low, forecast.quantile_mid_low, forecast.median, forecast.quantile_mid_high, forecast.quantile_high];
                expect(ordered).toEqual([...ordered].sort((a, b) => a - b));
                expect(forecast.quantile_low).toBeGreaterThanOrEqual(0);
            }
        }
    });
});

describe('backtest', () => {
    it('only trains on data before each split', () => {
        const points = backtest(yearly(), baselineById('global_median').forecast, ['202101', '202201'], 2);
        expect(points.map(point => point.period)).toEqual(['202101', '202102', '202201', '202202']);
        // Before 2021 only 2020 is known: its median is 65.
        expect(points[0].forecast.median).toBe(65);
    });

    it('rejects a split without training data', () => {
        expect(() => backtest(yearly(), baselineById('global_median').forecast, ['202001'], 1)).toThrow();
    });

    it('measures error and coverage', () => {
        const points = backtest(yearly(), baselineById('seasonal_median').forecast, ['202201'], 12);
        expect(meanAbsoluteError(points)).toBe(0);
        expect(coverage80(points)).toBe(1);
    });

    it('builds ResultPlot data with gaps outside the forecasts', () => {
        const cases = yearly();
        const points = backtest(cases, baselineById('seasonal_median').forecast, ['202201'], 1);
        const data = toResultPlotData(cases.slice(-13), points);
        expect(data.periods).toHaveLength(13);
        expect(data.averages[0]).toBeNull();
        expect(data.averages[1]).toEqual([10]);
        expect(data.ranges[1]).toEqual([10, 10]);
    });
});

describe('templates', () => {
    const [ewars, seasonal] = TEMPLATES;

    it('names configured models like chap-core', () => {
        expect(configuredModelName(ewars, 'default')).toBe('ewars_template');
        expect(configuredModelName(ewars, ' ')).toBe('ewars_template');
        expect(configuredModelName(ewars, 'rain_only')).toBe('ewars_template:rain_only');
    });

    it('starts from the template defaults', () => {
        expect(toConfiguredModel(ewars, defaultConfiguration(ewars))).toEqual({
            name: 'ewars_template',
            model_template: 'ewars_template',
            user_option_values: { n_lags: 3 },
            additional_continuous_covariates: ['rainfall', 'mean_temperature'],
        });
        expect(defaultConfiguration(seasonal)).toEqual({ configurationName: 'default', userOptionValues: {}, covariates: [] });
    });
});

describe('comparisons on the bundled data', () => {
    // The slides describe these results in words; keep them true when the data or baselines change.
    const score = (id: Parameters<typeof baselineById>[0], year: string) => {
        const testYear = TEST_YEARS.find(item => item.year === year)!;
        const points = backtest(SYNTHETIC_DISTRICT.cases, baselineById(id).forecast, testYear.splits, BACKTEST_HORIZON);
        return { mae: meanAbsoluteError(points), coverage: coverage80(points), width: meanBandWidth(points) };
    };

    it('persistence beats the seasonal median in the outbreak year, not in the normal year', () => {
        expect(score('seasonal_shift_persistence', '2024').mae).toBeLessThan(score('seasonal_median', '2024').mae * 0.7);
        expect(Math.abs(score('seasonal_shift_persistence', '2025').mae - score('seasonal_median', '2025').mae)).toBeLessThan(3);
    });

    it('the global median catches most values only with a very wide band', () => {
        const global = score('global_median', '2025');
        expect(global.coverage).toBeGreaterThan(0.75);
        expect(global.width).toBeGreaterThan(score('seasonal_median', '2025').width * 2.5);
        expect(global.mae).toBeGreaterThan(score('seasonal_median', '2025').mae * 2);
    });

    it('persistence is the closest baseline in the outbreak year (practice question outbreak-year-winner)', () => {
        const errors = BASELINES.map(baseline => ({ id: baseline.id, mae: score(baseline.id, '2024').mae }));
        expect(errors.reduce((best, item) => (item.mae < best.mae ? item : best)).id).toBe('seasonal_shift_persistence');
    });

    it('persistence is close and honest in the normal year (gallery: close and honest)', () => {
        const persistence = score('seasonal_shift_persistence', '2025');
        expect(persistence.coverage).toBeGreaterThanOrEqual(0.65);
        expect(persistence.coverage).toBeLessThanOrEqual(0.95);
        expect(persistence.mae).toBeLessThan(score('global_median', '2025').mae / 2);
    });

    it('persistence lags the season (gallery: a step behind)', () => {
        expect(score('persistence', '2025').mae).toBeGreaterThan(score('seasonal_shift_persistence', '2025').mae * 1.5);
    });
});

describe('roundAxisMax', () => {
    it('rounds to the leading digit, down when that cuts off under 5%', () => {
        expect(roundAxisMax(409)).toBe(400);
        expect(roundAxisMax(430)).toBe(500);
        expect(roundAxisMax(272)).toBe(300);
        expect(roundAxisMax(1040)).toBe(1000);
        expect(roundAxisMax(8)).toBe(8);
        expect(roundAxisMax(0)).toBe(1);
    });
});
