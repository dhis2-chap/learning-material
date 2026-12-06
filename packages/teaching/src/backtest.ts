import type { HighChartsData } from '@chap-blocks/ui';
import type { Forecaster, Quantiles } from './baselines';
import type { MonthlyCases } from '@learning-material/data';
import { N_ } from '@learning-material/deck/i18n';

export interface BacktestPoint {
    period: string;
    observed: number;
    forecast: Quantiles;
}

/**
 * Pretend each split month is "today": train on everything before it, forecast the next `horizon` months, and
 * keep those forecasts next to what was later observed. The splits should not overlap.
 */
export const backtest = (cases: MonthlyCases[], forecast: Forecaster, splits: string[], horizon: number): BacktestPoint[] =>
    splits.flatMap((split) => {
        const start = cases.findIndex(point => point.period === split);
        if (start < 1) throw new Error(`No training data before ${split}`);
        const future = cases.slice(start, start + horizon);
        const forecasts = forecast(cases.slice(0, start), future.map(point => point.period));
        return future.map((point, index) => ({ period: point.period, observed: point.value, forecast: forecasts[index] }));
    });

/** Mean absolute error of the median: how many cases the middle forecast missed by, on average. */
export const meanAbsoluteError = (points: BacktestPoint[]) =>
    points.reduce((sum, point) => sum + Math.abs(point.forecast.median - point.observed), 0) / points.length;

/** Share of observed values inside the 10–90 % band. A well-calibrated forecast lands near 0.8. */
export const coverage80 = (points: BacktestPoint[]) =>
    points.filter(point => point.observed >= point.forecast.quantile_low && point.observed <= point.forecast.quantile_high)
        .length / points.length;

/** ResultPlot data: observed values over the whole window, forecasts only where the backtest made them. */
export const toResultPlotData = (window: MonthlyCases[], points: BacktestPoint[]): HighChartsData => {
    const byPeriod = new Map(points.map(point => [point.period, point.forecast]));
    return {
        periods: window.map(point => point.period),
        realValues: window.map(point => point.value),
        averages: window.map(point => {
            const forecast = byPeriod.get(point.period);
            return forecast ? [forecast.median] : null;
        }),
        ranges: window.map(point => {
            const forecast = byPeriod.get(point.period);
            return forecast ? [forecast.quantile_low, forecast.quantile_high] : null;
        }),
        midranges: window.map(point => {
            const forecast = byPeriod.get(point.period);
            return forecast ? [forecast.quantile_mid_low, forecast.quantile_mid_high] : null;
        }),
    };
};

/** Average width of the 10–90 % band, in cases. A band can catch everything simply by being very wide. */
export const meanBandWidth = (points: BacktestPoint[]) =>
    points.reduce((sum, point) => sum + point.forecast.quantile_high - point.forecast.quantile_low, 0) / points.length;

export interface TestYear {
    year: string;
    label: string;
    /** Four starting points, each forecasting the next three months. */
    splits: string[];
}

export const BACKTEST_HORIZON = 3;

export const TEST_YEARS: TestYear[] = [
    { year: '2025', label: N_('2025 · a normal year'), splits: ['202501', '202504', '202507', '202510'] },
    { year: '2024', label: N_('2024 · an outbreak year'), splits: ['202401', '202404', '202407', '202410'] },
];

/**
 * A round top for a shared y axis: the highest value rounded to its leading digit (409 → 400, 272 → 300). Down when
 * that cuts off under 5%, so one tall point does not push the axis a whole step up; the chart's own rounding to a tick
 * would otherwise take 430 to 600.
 */
export const roundAxisMax = (highest: number) => {
    if (!(highest > 0)) return 1;
    const unit = 10 ** Math.floor(Math.log10(highest));
    const down = Math.floor(highest / unit) * unit;
    return highest - down <= highest * 0.05 ? down : Math.ceil(highest / unit) * unit;
};
