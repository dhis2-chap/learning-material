import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { skillRatio } from '@learning-material/session-2/compare';
import { plotCounts } from '@learning-material/session-2-practice/plots';
import { BASELINE, chap, PLOTTED, PROVINCES } from '../chap-data';
import { ALL_QUESTIONS, QUESTIONS } from '../questions';

describe('session 3 practice questions', () => {
    it('have unique ids the answers service accepts', () => {
        const ids = ALL_QUESTIONS.map(question => question.id);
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

// The numbers the questions name, worked out again from the saved Chap data.
describe('the numbers in the questions', () => {
    const { models, casePlots } = chap.data;
    const BEST = PLOTTED[0];
    const crps = (model: string) => models.find(item => item.model === model)!.crps!;
    const better = (model: string) => Math.round(skillRatio(crps(model), crps(BASELINE)) * 100);
    const counts = (model: string, orgUnit: string) => plotCounts(casePlots.plots.find(plot => plot.model === model && plot.orgUnit === orgUnit)!);

    it('eight configured models; the best has CRPS 6.9, the baseline model 10.8', () => {
        expect(models).toHaveLength(8);
        expect(models[0].model).toBe(BEST);
        expect([crps(BEST).toFixed(1), crps(BASELINE).toFixed(1)]).toEqual(['6.9', '10.8']);
    });

    it('the best is 36% better than the baseline model, the next 34%', () => {
        expect([better(models[0].model), better(models[1].model)]).toEqual([36, 34]);
    });

    it('the scores are an average over 18 provinces and 12 split points', () => {
        expect(casePlots.backtest).toEqual({ orgUnits: 18, splits: 12 });
    });

    it('province A: inside the 80% band in 10 of 12 weeks for the model, 6 for the baseline model', () => {
        const [model, baseline] = [counts(BEST, PROVINCES[0]), counts(BASELINE, PROVINCES[0])];
        expect([model.weeks, model.inside, baseline.inside]).toEqual([12, 10, 6]);
    });

    it('province B: below the model’s 80% band in 7 of 12 weeks, and the baseline model’s median is closer', () => {
        const [model, baseline] = [counts(BEST, PROVINCES[1]), counts(BASELINE, PROVINCES[1])];
        expect([model.weeks, model.below]).toEqual([12, 7]);
        expect(baseline.mae).toBeLessThan(model.mae);
    });
});
