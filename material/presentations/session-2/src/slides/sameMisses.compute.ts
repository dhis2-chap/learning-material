import { comparePeriodIds } from '@learning-material/data';

/** One forecast of a backtest, as far as this slide needs it. */
export interface ScoredForecast {
    orgUnit: string;
    period: string;
    /** Periods ahead of the split the forecast was made at. */
    horizon: number;
    reported: number;
    q10: number;
    q25: number;
    q50: number;
    q75: number;
    q90: number;
    /** |median − reported|, as Chap counts it for MAE and RMSE. */
    absoluteError: number;
}

export interface Miss extends ScoredForecast {
    /** This forecast's part of the sum of the misses: what it adds to MAE. */
    shareMae: number;
    /** This forecast's part of the sum of the squared misses: what it adds to RMSE before the root is taken. */
    shareRmse: number;
}

/**
 * One org unit's forecasts made a fixed number of periods ahead, in time order, each with its share of that series'
 * MAE and RMSE. MAE averages the misses and RMSE averages their squares, so the shares are of those two sums
 * (the same shares as packages/teaching's `contrastFromScores`, here within one org unit and horizon).
 * `reported` is every period of the org unit with a reported value, for the line the forecasts are drawn on.
 */
export const missesAtHorizon = (forecasts: ScoredForecast[], orgUnit: string, horizon: number) => {
    const own = forecasts.filter(forecast => forecast.orgUnit === orgUnit);
    const chosen = own.filter(forecast => forecast.horizon === horizon).sort((a, b) => comparePeriodIds(a.period, b.period));
    const total = chosen.reduce((sum, forecast) => sum + forecast.absoluteError, 0);
    const totalSquared = chosen.reduce((sum, forecast) => sum + forecast.absoluteError ** 2, 0);
    const misses: Miss[] = chosen.map(forecast => ({
        ...forecast,
        shareMae: total ? forecast.absoluteError / total : 0,
        shareRmse: totalSquared ? forecast.absoluteError ** 2 / totalSquared : 0,
    }));
    const reported = [...new Map(own.map(forecast => [forecast.period, forecast.reported])).entries()]
        .map(([period, value]) => ({ period, value }))
        .sort((a, b) => comparePeriodIds(a.period, b.period));
    const mae = chosen.length ? total / chosen.length : 0;
    const rmse = chosen.length ? Math.sqrt(totalSquared / chosen.length) : 0;
    return { misses, reported, mae, rmse };
};
