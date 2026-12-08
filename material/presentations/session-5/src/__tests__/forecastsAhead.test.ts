import { describe, expect, it } from 'vitest';
import { type EvaluationPlotData, type ForecastRow, noticeOptions, sharedMaxY, weeksAhead } from '../forecastsAhead';

const row = (period: string, split: string, median: number): ForecastRow => [period, split, median - 2, median - 1, median, median + 1, median + 2];
const reported = (from: number, to: number): [string, number][] =>
    Array.from({ length: to - from + 1 }, (_, index) => [`2026W${String(from + index).padStart(2, '0')}`, from + index]);

const plot: EvaluationPlotData = {
    label: 'W17',
    orgUnits: [{ id: 'a', name: 'Alpha' }],
    orgUnit: 'a',
    evaluations: [{
        name: 'W17', model: 'chap-mstl-arima:weekly', horizon: 2, forecasts: [
            // Two splits, each forecasting two weeks. Out of order, as they may come.
            row('2026W11', '2026W10', 110), row('2026W10', '2026W09', 100), row('2026W11', '2026W09', 200), row('2026W12', '2026W10', 210),
        ],
    }],
    reported: reported(1, 14),
};

describe('the evaluation plot', () => {
    it('joins the forecasts made the same number of weeks ahead, one from each split', () => {
        const one = weeksAhead(plot, 1, 2)!;
        expect(one.periods).toEqual(['2026W08', '2026W09', '2026W10', '2026W11']);
        expect(one.models[0].data.averages).toEqual([null, null, [100], [110]]);
        expect(one.models[0].data.ranges).toEqual([null, null, [98, 102], [108, 112]]);
        expect(one.models[0].data.midranges).toEqual([null, null, [99, 101], [109, 111]]);
        expect(one.models[0].data.realValues).toEqual([8, 9, 10, 11]);
        const two = weeksAhead(plot, 2, 2)!;
        expect(two.periods).toEqual(['2026W09', '2026W10', '2026W11', '2026W12']);
        expect(two.models[0].data.averages).toEqual([null, null, [200], [210]]);
    });

    it('offers only the weeks of notice that leave no gaps, and uses the longest lead up to the notice', () => {
        expect(noticeOptions(plot)).toEqual([1, 2]);
        // A step of 2 between splits of 2 weeks: forecasts made 2 weeks before exist only every other week.
        const stepped: EvaluationPlotData = { ...plot, evaluations: [{ ...plot.evaluations[0], forecasts: [
            row('2026W09', '2026W09', 10), row('2026W10', '2026W09', 20), row('2026W11', '2026W11', 30), row('2026W12', '2026W11', 40),
        ] }] };
        expect(noticeOptions(stepped)).toEqual([2]);
        expect(weeksAhead(stepped, 2, 0)!.models[0].data.averages).toEqual([[20], [30], [40]]);
        expect(weeksAhead(stepped, 1, 0)!.models[0].data.averages).toEqual([[10], null, [30]]);
    });

    it('starts at the first week reported when there is less context, and gives nothing without forecasts', () => {
        expect(weeksAhead(plot, 1, 50)!.periods[0]).toBe('2026W01');
        expect(weeksAhead(plot, 3)).toBeNull();
        expect(weeksAhead({ ...plot, reported: [] }, 1)).toBeNull();
    });

    it('draws every model on the scale of the highest band or reported value', () => {
        expect(sharedMaxY(weeksAhead(plot, 2, 2)!.models)).toBe(212);
    });
});
