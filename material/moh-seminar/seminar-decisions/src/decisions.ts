// The two decisions of this deck, worked out from a forecast's possible values the way chap-core does it.

/**
 * The probability that cases cross a threshold: the share of the forecast's possible values above it. chap-core's
 * `alert_service.raise_alerts_for_prediction` does `np.mean(values > threshold)` on the forecast's samples.
 */
export const exceedanceShare = (values: number[], threshold: number) =>
    values.length ? values.filter(value => value > threshold).length / values.length : Number.NaN;

export interface LevelCheck {
    /** The level's name in the policy, e.g. `monitor`. */
    name: string;
    /** The threshold for this week and org unit, or null when Chap could not work one out. */
    threshold: number | null;
    /** The probability at or above which the level raises a signal (`exceedance_threshold` in chap-core). */
    required: number;
}

/**
 * The signal a week raises: the most severe level whose threshold is crossed with at least the required probability.
 * Levels come least severe first, as in the policy; a level without a threshold is skipped, as chap-core does.
 */
export const signalLevel = (values: number[], levels: LevelCheck[]): string | null => {
    let raised: string | null = null;
    for (const level of levels) {
        if (level.threshold === null) continue;
        if (exceedanceShare(values, level.threshold) >= level.required) raised = level.name;
    }
    return raised;
};

export interface ForecastRow {
    id: string;
    /** People in the org unit, or null when the dataset has none. */
    population: number | null;
    /** The 80% band and the median of the forecast, in cases. */
    low: number;
    median: number;
    high: number;
}

export type Measure = 'cases' | 'incidence';

/** Cases per this many people, on the ranking slides. The order does not depend on it. */
export const INCIDENCE_PER = 100_000;

export interface RankedRow extends ForecastRow {
    /** 1 for the org unit with the highest median. */
    rank: number;
    /** The band and median in the measure ranked by. */
    shown: { low: number; median: number; high: number };
}

/**
 * The org units ordered by median forecast, highest first: in cases, or in cases per person as chap-core's org unit
 * ranking metric does (`org_unit_ranking.py`: the median forecast divided by the population; org units without a
 * population are left out).
 */
export const rankOrgUnits = (rows: ForecastRow[], measure: Measure): RankedRow[] =>
    rows
        .flatMap((row) => {
            if (measure === 'cases') return [{ ...row, shown: { low: row.low, median: row.median, high: row.high } }];
            if (!row.population || row.population <= 0) return [];
            const scale = INCIDENCE_PER / row.population;
            return [{ ...row, shown: { low: row.low * scale, median: row.median * scale, high: row.high * scale } }];
        })
        .sort((a, b) => b.shown.median - a.shown.median || a.id.localeCompare(b.id))
        .map((row, index) => ({ ...row, rank: index + 1 }));

/**
 * Org units below the first `top` whose 80% band reaches above the median of the last org unit inside: the forecast
 * does not rule out that they belong among the first `top`.
 */
export const closeBelowCut = (ranked: RankedRow[], top: number): RankedRow[] => {
    const last = ranked[top - 1];
    if (!last) return [];
    return ranked.slice(top).filter(row => row.shown.high > last.shown.median);
};
