import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Presentation } from '@learning-material/deck';
import { chap } from '../chap-data';
import { exceedanceShare, rankOrgUnits } from '../decisions';
import { fakeBrowser } from './browser';

// chap-blocks' map component loads a map library the test runner cannot read. No slide here draws a map.
vi.mock('../../../../../vendor/chap-blocks/packages/ui/src/components/maps/MapItem', () => ({ default: () => null, MapContext: {} }));

let presentation: Presentation;
let views: { rowsFor: typeof import('../slides/RankingViews').rowsFor } & Pick<typeof import('../slides/SignalViews'), 'LEVELS' | 'weeksAt'>;
beforeAll(async () => {
    fakeBrowser();
    ({ presentation } = await import('../slides'));
    views = { ...(await import('../slides/RankingViews')), ...(await import('../slides/SignalViews')) };
});

describe('the slide list', () => {
    it('builds, with unique titles and no template text', () => {
        expect(presentation.slides).toHaveLength(20);
        const titles = presentation.slides.map(slide => slide.title);
        expect(new Set(titles).size).toBe(titles.length);
        expect(titles.join(' ')).not.toMatch(/Part one|Part two|Two ideas/);
    });
    it('puts every slide after the opening in one of the two parts', () => {
        const parts = presentation.slides.map(slide => slide.part).filter(part => part !== undefined);
        expect(new Set(parts)).toEqual(new Set([0, 1]));
    });
    it('has no slide that needs a live join', () => {
        expect(presentation.slides.filter(slide => slide.live?.length)).toEqual([]);
    });
});

// What the slide texts say about the saved forecast. If a new snapshot changes it, change the text too.
describe('the saved Chap data', () => {
    it('has a signal policy with levels from least to most severe', () => {
        expect(views.LEVELS.length).toBeGreaterThanOrEqual(1);
        expect(views.LEVELS.map(level => level.name)).toEqual(chap.data.signals.policy.levels.map(level => level.name));
    });
    it('has 99 possible values per week, in rising order', () => {
        for (const week of chap.data.signals.weeks) {
            expect(week.values).toHaveLength(99);
            expect([...week.values].sort((a, b) => a - b)).toEqual(week.values);
        }
    });
    it('has the median below every threshold, and part of the forecast above, as the slide says', () => {
        for (const level of views.LEVELS) {
            const weeks = views.weeksAt(level.index);
            expect(weeks.length).toBeGreaterThan(0);
            for (const week of weeks) expect(week.share).toBeLessThan(0.5);
            expect(weeks.some(week => week.share > 0)).toBe(true);
            for (const week of weeks) expect(week.share).toBe(exceedanceShare(week.values, week.threshold));
        }
    });
    it('can rank every org unit per person in every week', () => {
        chap.data.ranking.periods.forEach((_, week) => {
            expect(rankOrgUnits(views.rowsFor(week), 'incidence')).toHaveLength(chap.data.ranking.orgUnits.length);
        });
    });
});
