import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Presentation } from '@learning-material/deck';
import { fakeBrowser } from './browser';

// The quiz block reads saved answers and needs a real browser; every other slide is rendered here at each of its
// steps, so a view that throws on the saved data, or prints a missing number, fails the build.
let presentation: Presentation;
let data: typeof import('../data');
beforeAll(async () => {
    fakeBrowser();
    ({ presentation } = await import('../slides'));
    data = await import('../data');
}, 120_000);

describe('seminar-statistics: the slides', () => {
    it('has a part for every slide, a section for every part and no title used twice', () => {
        const titles = presentation.slides.map(slide => slide.title);
        expect(new Set(titles).size).toBe(titles.length);
        for (const slide of presentation.slides.slice(2)) expect(slide.part).toBeTypeOf('number');
        expect(presentation.parts.every((_, part) => presentation.slides.some(slide => slide.part === part && slide.kind === 'section'))).toBe(true);
    });

    it('render at every step without a missing number', () => {
        const slides = presentation.slides.filter(slide => !slide.title.startsWith('Quick check'));
        for (const slide of slides) {
            for (let step = 0; step <= (slide.steps ?? 0); step += 1) {
                const html = renderToStaticMarkup(<>{slide.content({ step })}</>);
                expect(html.length, slide.title).toBeGreaterThan(0);
                expect(html, slide.title).not.toMatch(/NaN|undefined|Infinity/);
            }
        }
    });
});

describe('seminar-statistics: what the slides say about the saved data', () => {
    const round = (season: number) => data.CV_ROUNDS.find(item => item.season === season)!;

    it('has one point for each season except the one left out', () => {
        expect(data.ROWS).toHaveLength(data.DISTRICTS.length * (data.SEASON_COUNT + 1));
        expect(data.SEASON_MEANS.some(row => row.season === data.SEASON_LEFT_OUT)).toBe(false);
        expect(data.SEASON_MEANS.every(row => row.covariates.length === data.COVARIATES.length && row.peak > 0)).toBe(true);
    });

    it('the line on January temperature is clear, on the training data and on unseen seasons', () => {
        expect(data.COUNTRY_LINE.slope).toBeGreaterThan(5);
        expect(data.COUNTRY_R2).toBeGreaterThan(0.4);
        expect(data.ONE.cv).toBeGreaterThan(0.3);
        expect(data.ONE.cv).toBeLessThan(data.ONE.r2);
        expect(data.COUNTRY_RMSE).toBeGreaterThan(data.COUNTRY_MAE);
        expect(data.LARGEST_ERROR.share).toBeGreaterThan(0.2);
    });

    it('curves of higher degree fit the seasons better, and predict unseen seasons worse', () => {
        const [line, , , last] = data.CURVES;
        expect(data.CURVES.map(curve => curve.degree)).toEqual([1, 2, 4, 6]);
        data.CURVES.slice(1).forEach((curve, index) => {
            expect(curve.scores.r2).toBeGreaterThan(data.CURVES[index].scores.r2);
            expect(curve.scores.adjusted).toBeLessThan(data.CURVES[index].scores.adjusted);
        });
        expect(last.scores.cv).toBeLessThan(-10);
        expect(line.at(23)).toBeCloseTo(data.COUNTRY_LINE.intercept + data.COUNTRY_LINE.slope * 23, 6);
    });

    it('the rounds of cross-validation go wrong where the curve has to reach beyond the seasons it was fitted to', () => {
        expect(data.ROUND_DEGREE).toBe(6);
        expect(Math.abs(round(2012).predicted - round(2012).peak)).toBeLessThan(5);
        expect(Math.abs(round(2018).predicted - round(2018).peak)).toBeGreaterThan(10);
        expect(Math.abs(round(2015).predicted - round(2015).peak)).toBeGreaterThan(10);
        expect(round(2015).predicted).toBeLessThan(100);
        expect(round(2010).predicted).toBeLessThan(-100);
        expect(Math.abs(round(2010).line - round(2010).peak)).toBeLessThan(5);
    });

    it('the covariates differ much in what they say about unseen seasons', () => {
        const cv = data.SINGLE.map(item => item.scores.cv);
        expect(Math.max(...cv)).toBeGreaterThan(0.4);
        expect(Math.min(...cv)).toBeLessThan(0);
        expect(data.SINGLE.find(item => item.key === 't1')!.scores.cv).toBeCloseTo(data.ONE.cv, 8);
    });

    it('choosing among the eight one-covariate models holds up under nested cross-validation', () => {
        expect(data.SINGLE_NESTED_ROUNDS).toHaveLength(data.SEASON_COUNT);
        expect(data.SINGLE_NESTED_ROUNDS.every(round => round.picked.length === 1)).toBe(true);
        expect(data.SINGLE_CHOSEN_ON_ALL.cv).toBeCloseTo(Math.max(...data.SINGLE.map(item => item.scores.cv)), 8);
        expect(data.SINGLE_NESTED_R2).toBeLessThan(data.SINGLE_CHOSEN_ON_ALL.cv);
        expect(data.SINGLE_NESTED_R2).toBeGreaterThan(data.NESTED_R2 + 0.3);
        expect(data.SINGLE_NESTED_PICKS.reduce((sum, item) => sum + item.rounds.length, 0)).toBe(data.SEASON_COUNT);
    });

    it('the best of the 255 models scores well, and nested cross-validation shows that the choice does not hold up', () => {
        expect(data.CLIMATE_SELECTION.count).toBe(255);
        expect(data.CLIMATE_SELECTION.best.cv).toBeGreaterThan(data.ONE.cv);
        expect(data.CLIMATE_SELECTION.medianCv).toBeLessThan(data.CLIMATE_SELECTION.best.cv - 0.2);
        expect(data.NESTED_ROUNDS).toHaveLength(data.SEASON_COUNT);
        expect(data.NESTED_R2).toBeLessThan(0);
        expect(data.NESTED_R2).toBeLessThan(data.ONE.cv - 0.3);
        expect(data.NESTED_CHOICES.different).toBeGreaterThan(2);
        // Each round's own score is as good as the one from all the seasons: the optimism is in every round.
        expect(data.NESTED_ROUNDS.every(round => round.inner > 0.3)).toBe(true);
    });

    it('the ranges hold about the share of the seasons they are said to hold', () => {
        const [wide, narrow] = data.RANGES;
        expect(wide.inside / data.SEASON_COUNT).toBeGreaterThan(0.65);
        expect(wide.inside / data.SEASON_COUNT).toBeLessThan(0.9);
        expect(narrow.width).toBeLessThan(wide.width);
        expect(narrow.inside / data.SEASON_COUNT).toBeGreaterThan(0.35);
        expect(narrow.inside / data.SEASON_COUNT).toBeLessThan(0.65);
    });

    it('eight covariates fit the training data better and unseen seasons worse, and ridge does not beat one covariate', () => {
        expect(data.EIGHT.r2).toBeGreaterThan(data.ONE.r2 + 0.2);
        expect(data.EIGHT.cv).toBeLessThan(data.ONE.cv - 0.2);
        expect(data.FLEXIBLE_RIDGE.covariates).toBe(44);
        expect(data.FLEXIBLE_RIDGE.covariates).toBeGreaterThan(data.SEASON_COUNT);
        expect(data.EIGHT_RIDGE.cv).toBeGreaterThan(data.EIGHT.cv);
        expect(data.EIGHT_RIDGE.cv).toBeLessThan(data.ONE.cv);
        expect(data.FLEXIBLE_RIDGE.cv).toBeLessThan(data.ONE.cv);
    });

    it('the spread of the monthly cases grows with their mean and is far above what a Poisson would give', () => {
        expect(data.MONTH_CASES).toHaveLength(12);
        expect(data.CASES_MEAN_SPREAD_CORRELATION).toBeGreaterThan(0.8);
        expect(data.MONTH_CASES.every(row => row.spread > 10 * Math.sqrt(row.mean))).toBe(true);
    });
});
