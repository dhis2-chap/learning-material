import { describe, expect, it } from 'vitest';
import { chap } from '../chap-data';
import { evaluationPlot, metricRows, missedWeeks, weekLabel, weekList } from './plotOrMetric.compute';

describe('evaluationPlot', () => {
    const entries = [
        { period: '2026W02', quantile: 0.9, value: 9 },
        { period: '2026W02', quantile: 0.1, value: 3 },
        { period: '2026W02', quantile: 0.5, value: 6 },
        { period: '2026W01', quantile: 0.1, value: 2 },
        { period: '2026W01', quantile: 0.25, value: 3 },
        { period: '2026W01', quantile: 0.5, value: 4 },
        { period: '2026W01', quantile: 0.9, value: 8 },
        { period: '2026W03', quantile: 0.5, value: 5 }, // no band: left out
    ];
    const reported = [
        { pe: '2025W51', value: 1 },
        { pe: '2025W50', value: 7 },
        { pe: '2025W52', value: null },
        { pe: '2026W01', value: 8 },
        { pe: '2026W02', value: 12 },
    ];

    it('puts the weeks in order with their band, median and what was reported', () => {
        const plot = evaluationPlot(entries, reported);
        expect(plot.weeks).toEqual([
            { period: '2026W01', low: 2, median: 4, high: 8, reported: 8, inside: true },
            { period: '2026W02', low: 3, median: 6, high: 9, reported: 12, inside: false },
        ]);
        expect(missedWeeks(plot)).toEqual(['2026W02']);
    });

    it('keeps only reported weeks before the forecast, oldest first, at most as many as asked', () => {
        expect(evaluationPlot(entries, reported).before).toEqual([
            { period: '2025W50', reported: 7 },
            { period: '2025W51', reported: 1 },
        ]);
        expect(evaluationPlot(entries, reported, 1).before).toEqual([{ period: '2025W51', reported: 1 }]);
    });

    it('does not count a week with nothing reported as a miss', () => {
        const plot = evaluationPlot(entries, []);
        expect(plot.weeks.map(week => week.reported)).toEqual([null, null]);
        expect(missedWeeks(plot)).toEqual([]);
        expect(evaluationPlot([], reported)).toEqual({ before: [], weeks: [] });
    });
});

describe('week labels', () => {
    it('names weeks the way the slide says them', () => {
        expect(weekLabel('2026W08')).toBe('week 8');
        expect(weekLabel('202603')).toBe('202603');
        expect(weekList([])).toBe('');
        expect(weekList(['2026W33'])).toBe('week 33');
        expect(weekList(['2026W33', '2026W34'])).toBe('weeks 33 and 34');
        expect(weekList(['2026W30', '2026W33', '2026W34'])).toBe('weeks 30, 33 and 34');
    });
});

describe('metricRows', () => {
    it('sorts by CRPS, lowest first, drops models without one and cuts the list', () => {
        const models = [
            { id: 1, model: 'c', splits: 12, crps: 9, mae: 11 },
            { id: 2, model: 'none', splits: 12, crps: null, mae: 1 },
            { id: 3, model: 'a', splits: 12, crps: 2, mae: null },
            { id: 4, model: 'b', splits: 12, crps: 5, mae: 6 },
        ];
        expect(metricRows(models, 2)).toEqual([
            { id: 3, model: 'a', crps: 2, mae: null },
            { id: 4, model: 'b', crps: 5, mae: 6 },
        ]);
    });
});

describe('the snapshot saved with this presentation', () => {
    const { evaluation, models } = chap.data;
    const plot = evaluationPlot(evaluation.entries, evaluation.actualCases);

    it('gives one plot: a forecast from the split period, with something reported every week', () => {
        expect(plot.weeks.length).toBeGreaterThan(0);
        expect(plot.weeks[0].period).toBe(evaluation.splitPeriod);
        expect(plot.weeks.every(week => week.reported !== null && week.low <= week.median && week.median <= week.high)).toBe(true);
        expect(plot.before.length).toBeGreaterThan(0);
    });

    it('has the plotted backtest among the models in the table', () => {
        const rows = metricRows(models);
        expect(rows.length).toBeGreaterThan(1);
        expect(rows.some(row => row.id === evaluation.backtest.id)).toBe(true);
    });
});
