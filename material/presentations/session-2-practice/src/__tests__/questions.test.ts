import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DISTRICT, SYNTHETIC_DISTRICT_LONG } from '@learning-material/data';
import { skillRatio, targetDistance } from '@learning-material/session-2/compare';
// The capacity demo's own file: the package's index also loads its views, which need a browser.
import { capacityGrid, capacitySetup, fitCapacity } from '../../../../../packages/teaching/src/capacity';
// Session 2's saved results and demos, which the slides taken from it show. Read from its folder: they are not part
// of what its package exports.
import winners from '../../../session-2/src/slides/baselineBiasThailand.json';
import { crpsParts } from '../../../session-2/src/slides/crps.compute';
import pool from '../../../session-2/src/slides/modelPoolSelection.json';
import { bandsView } from '../../../session-2/src/slides/readingBands.data';
import { chap } from '../chap-data';
import { plotCounts, weekNumber, type PlotData } from '../plots';
import { ALL_QUESTIONS, OPEN_QUESTION, QUESTIONS } from '../questions';

describe('session 2 practice questions', () => {
    it('have unique ids the answers service accepts', () => {
        const ids = [...ALL_QUESTIONS.map(question => question.id), OPEN_QUESTION.id];
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    });

    it('are all asked on a slide, once each', () => {
        const source = readFileSync(new URL('../slides.tsx', import.meta.url), 'utf8');
        for (const key of Object.keys(QUESTIONS)) expect(source.match(new RegExp(`QUESTIONS\\.${key}\\b`, 'g')) ?? [], key).toHaveLength(1);
    });

    it('have exactly one right answer each, and distinct options', () => {
        for (const question of ALL_QUESTIONS) {
            expect(question.options.filter(option => option.correct), question.id).toHaveLength(1);
            expect(new Set(question.options.map(option => option.label)).size, question.id).toBe(question.options.length);
        }
    });
});

/** Every text of a question: what is asked, the options and their explanations. */
const textOf = (question: (typeof ALL_QUESTIONS)[number]) => [question.question, ...question.options.flatMap(option => [option.label, option.explanation])].join(' ');

// The numbers the questions name, worked out again from what the slides show.
describe('the numbers in the questions', () => {
    const { practicePlots, models } = chap.data;
    const variant = (name: string): PlotData => practicePlots.variants.find(plot => plot.model.endsWith(`:${name}`))!;
    const scores = (model: string) => models.find(item => item.model === model)!;
    const BASELINE = 'configurable_baseline_model:baseline';
    const MODEL = 'mstl_multistep_model:lao_weekly_ocs';

    it('three bands around one median: 2, 0 and 8 of 12 weeks outside', () => {
        const [baseline, wide, narrow] = ['baseline', 'wide', 'narrow'].map(name => plotCounts(variant(name)));
        expect([baseline.weeks, baseline.weeks - baseline.inside]).toEqual([12, 2]);
        expect(wide.inside).toBe(12);
        expect(narrow.weeks - narrow.inside).toBe(8);
        // The same median in all three, week by week.
        expect(variant('wide').weeks.map(week => week[3])).toEqual(variant('baseline').weeks.map(week => week[3]));
        expect(variant('narrow').weeks.map(week => week[3])).toEqual(variant('baseline').weeks.map(week => week[3]));
        // "up to 200 cases in a week where 38 were reported"
        const widest = variant('wide').weeks.reduce((top, week) => (week[5] > top[5] ? week : top));
        expect([Math.round(widest[5]), widest[6]]).toEqual([200, 38]);
    });

    it('the three as scores: the same MAE, CRPS best for the baseline model, coverage 35.1%, 86.1% and 62.5%', () => {
        const [baseline, wide, narrow, point] = ['baseline', 'wide', 'narrow', 'point'].map(name => scores(`configurable_baseline_model:${name}`));
        expect(wide.mae).toBeCloseTo(baseline.mae!, 6);
        expect(narrow.mae).toBeCloseTo(baseline.mae!, 6);
        expect(baseline.crps!).toBeLessThan(narrow.crps!);
        expect(narrow.crps!).toBeLessThan(wide.crps!);
        expect([narrow, wide, baseline].map(item => (item.coverage_10_90! * 100).toFixed(1))).toEqual(['35.1', '86.1', '62.5']);
        expect([wide, narrow, baseline].filter(item => item.coverage_10_90! >= 0.8)).toEqual([wide]);
        // With a band, CRPS is below the MAE of 14.3.
        for (const item of [baseline, wide, narrow]) expect(item.crps!).toBeLessThan(item.mae!);
        // No band: CRPS is MAE, 14.3.
        expect(plotCounts(variant('point')).width).toBe(0);
        expect([point.mae!.toFixed(1), point.crps!.toFixed(1)]).toEqual(['14.3', '14.3']);
    });

    it('the forecast that is too high: median above in 10 of 12 weeks, reported below the band in 7', () => {
        const counts = plotCounts(variant('biased_over'));
        expect([counts.weeks, counts.medianAbove, counts.below, counts.above]).toEqual([12, 10, 7, 0]);
        // The band holds the peak.
        const peak = variant('biased_over').weeks.reduce((top, week) => ((week[6] ?? 0) > (top[6] ?? 0) ? week : top));
        expect(peak[5]).toBeGreaterThan(peak[6]!);
    });

    it('three provinces: A and B inside all 12 weeks, C below the band in 9', () => {
        const [a, b, c] = practicePlots.provinces.map(plotCounts);
        expect([a.inside, b.inside]).toEqual([12, 12]);
        expect([c.weeks, c.below]).toEqual([12, 9]);
        // B: 558 reported in week 33, median 316, band up to about 560.
        const peak = practicePlots.provinces[1].weeks.reduce((top, week) => ((week[6] ?? 0) > (top[6] ?? 0) ? week : top));
        expect([weekNumber(peak[0]), peak[6], Math.round(peak[3])]).toEqual([33, 558, 316]);
        expect(peak[5]).toBeGreaterThan(558);
        expect(peak[5]).toBeLessThan(565);
        expect(Math.round(peak[1])).toBe(145);
        // C: a median around 150 in weeks where 30 to 40 were reported.
        expect(practicePlots.provinces[2].weeks.filter(week => week[3] > 140 && week[6]! >= 30 && week[6]! <= 40)).toHaveLength(3);
        // C: the model's median off by 59 cases a week on average, the baseline model's by 37.
        expect([Math.round(c.mae), Math.round(plotCounts(practicePlots.baselineInC).mae)]).toEqual([59, 37]);
        expect(practicePlots.backtest).toEqual({ orgUnits: 18, splits: 12 });
    });

    it('the model against the baseline model: 34% better on CRPS', () => {
        expect(Math.round(skillRatio(scores(MODEL).crps!, scores(BASELINE).crps!) * 100)).toBe(34);
    });

    it('the table of models: three better than the baseline model on CRPS, biased_under 10.8% better and 3.6 points further from 80%', () => {
        const baseline = scores(BASELINE);
        const better = models.filter(item => item.model !== BASELINE && item.crps! < baseline.crps!).map(item => item.model);
        expect(models).toHaveLength(8);
        expect(better.sort()).toEqual(['configurable_baseline_model:biased_under', 'mstl_arima:laos_weekly', MODEL].sort());
        const under = scores('configurable_baseline_model:biased_under');
        expect([under.crps!.toFixed(1), baseline.crps!.toFixed(1)]).toEqual(['9.7', '10.8']);
        expect((skillRatio(under.crps!, baseline.crps!) * 100).toFixed(1)).toBe('10.8');
        expect([(under.coverage_10_90! * 100).toFixed(1), (baseline.coverage_10_90! * 100).toFixed(1)]).toEqual(['58.9', '62.5']);
        expect((targetDistance(under.coverage_10_90!, baseline.coverage_10_90!, 0.8) * 100).toFixed(1)).toBe('-3.6');
    });

    it('coverage above the target: 90% against 70% is 10 points closer', () => {
        expect(targetDistance(0.9, 0.7, 0.8)).toBeCloseTo(0.1, 10);
    });

    it('CRPS on the invented forecast: a wider band is better far from the median, worse close to it', () => {
        const week = bandsView().weeks[6];
        const resized = (width: number) => week.samples.map(value => Math.max(0, week.median + (value - week.median) * width));
        const crps = (width: number, reported: number) => crpsParts(resized(width), reported).crps;
        expect(crps(2, week.median)).toBeGreaterThan(crps(0.5, week.median));
        expect(crps(2, week.median + 60)).toBeLessThan(crps(0.5, week.median + 60));
    });

    it('overfitting: about 9 and 99 cases off with 18 past months, the held-out year best with 9', () => {
        const setup = capacitySetup(SYNTHETIC_DISTRICT);
        if ('problem' in setup) throw new Error(setup.problem);
        const fits = setup.steps.map(step => fitCapacity(setup, step, undefined, {}));
        const last = fits[fits.length - 1];
        expect([fits[0].pastPeriods, Math.round(fits[0].testError)]).toEqual([1, 28]);
        expect([last.pastPeriods, Math.round(last.trainError), Math.round(last.testError)]).toEqual([18, 9, 99]);
        const best = fits.reduce((top, fit) => (fit.testError < top.testError ? fit : top));
        expect([best.pastPeriods, Math.round(best.testError)]).toEqual([9, 20]);
        // The training years only get better.
        expect(fits.every((fit, index) => index === 0 || fit.trainError < fits[index - 1].trainError)).toBe(true);
    });

    it('the pick on the validation year: about 11 cases off on 2024, 35 on 2025, number 124 of 128', () => {
        const setup = capacitySetup(SYNTHETIC_DISTRICT_LONG);
        if ('problem' in setup) throw new Error(setup.problem);
        const cells = capacityGrid(setup)!.fits.flat();
        const pick = cells.reduce((top, fit) => (fit.validationError < top.validationError ? fit : top));
        expect(cells).toHaveLength(128);
        expect([Math.round(pick.validationError), Math.round(pick.testError)]).toEqual([11, 35]);
        expect([...cells].sort((a, b) => a.testError - b.testError).indexOf(pick) + 1).toBe(124);
        expect([setup.periods[setup.testStart - setup.periodsPerYear].slice(0, 4), setup.periods[setup.testStart].slice(0, 4)]).toEqual(['2024', '2025']);
    });

    it('the winners of 1997 and 1998, the year after', () => {
        const { biases, years, scores: byYear } = winners;
        const noShift = biases.indexOf(0);
        const result = (year: number) => {
            const index = years.indexOf(year);
            const winner = byYear[index].indexOf(Math.min(...byYear[index]));
            return {
                gain: ((1 - byYear[index][winner] / byYear[index][noShift]) * 100).toFixed(1),
                next: ((1 - byYear[index + 1][winner] / byYear[index + 1][noShift]) * 100).toFixed(1),
                rank: [...byYear[index + 1]].sort((a, b) => a - b).indexOf(byYear[index + 1][winner]) + 1,
            };
        };
        expect(result(1997)).toEqual({ gain: '3.2', next: '-12.9', rank: 14 });
        expect(result(1998)).toEqual({ gain: '5.2', next: '4.7', rank: 1 });
    });

    it('more models, Laos: the gap is about 2 points with 2 models and 5 with 7', () => {
        const rows = pool.countries.laos.byN;
        const [first, last] = [rows[0], rows[rows.length - 1]];
        expect([first.n, last.n]).toEqual([2, 7]);
        expect([Math.round((first.mean.validation - first.mean.next) * 100), Math.round((last.mean.validation - last.mean.next) * 100)]).toEqual([2, 5]);
        expect([Math.round(first.mean.next * 100), Math.round(last.mean.next * 100), Math.round(last.mean.validation * 100)]).toEqual([3, 11, 16]);
        // The gap grows with every model added.
        expect(rows.every((row, index) => index === 0 || row.mean.validation - row.mean.next > rows[index - 1].mean.validation - rows[index - 1].mean.next)).toBe(true);
    });

    it('are the ones the questions name', () => {
        expect(textOf(QUESTIONS.bandTooNarrow)).toContain('8 of the 12 weeks');
        expect(textOf(QUESTIONS.bandBestCrps)).toContain('up to 200 cases in a week where 38 were reported');
        expect(textOf(QUESTIONS.rowOfWidest)).toContain('coverage 86.1%');
        expect(textOf(QUESTIONS.noBandCrps)).toContain('14.3');
        expect(textOf(QUESTIONS.forecastTooHigh)).toContain('10 of the 12 weeks');
        expect(textOf(QUESTIONS.provinceWithProblem)).toContain('9 of the 12 weeks');
        expect(textOf(QUESTIONS.scoreAndPlot)).toContain('34% better');
        expect(textOf(QUESTIONS.peakInProvinceB)).toContain('558 cases were reported in week 33, and the median that week is 316');
        expect(textOf(QUESTIONS.checkProvinceC)).toContain('off by 37 cases a week on average in province C, and the model’s by 59');
        expect(textOf(QUESTIONS.peakInProvinceB)).toContain('from about 145 to about 560 cases');
        expect(textOf(QUESTIONS.bestPastMonths)).toContain('With 1 past month the model is off by about 28 cases on the held-out year');
        expect(textOf(QUESTIONS.greenAndRed)).toContain('3.6 points further from 80%');
        expect(textOf(QUESTIONS.greenAndRed)).toContain('+10.8%');
        expect(textOf(QUESTIONS.pickOnTestYear)).toContain('about 11 cases on 2024 and about 35 on 2025');
        expect(textOf(QUESTIONS.pickGetsBetter)).toContain('about 3% better than the baseline model the next year with 2 models, and about 11% with 7');
        expect(textOf(QUESTIONS.winnersYearAfter)).toContain('3.2% better on its own year, 12.9% worse the year after');
    });
});
