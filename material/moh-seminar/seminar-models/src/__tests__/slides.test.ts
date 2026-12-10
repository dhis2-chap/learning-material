import { describe, expect, it, vi } from 'vitest';
import { chap } from '../chap-data';
import { cases, forecastByPeriod, periodName, periodTick, periodWord } from '../forecast';

/** Stands in for a browser object while modules load: any property, call or `in` check gives the same stand-in or null. */
const anything = (): unknown => {
    const stub: unknown = new Proxy(function () {}, {
        get: (_target, key) => (key === Symbol.toPrimitive ? () => '' : key === 'getItem' ? () => null : stub),
        apply: () => stub,
        has: () => true,
    });
    return stub;
};

// The Modeling App's blocks need a browser and a bundler to load. The slide list only needs their names, so each
// export is a stand-in here.
const blocks = vi.hoisted(() => () => new Proxy({}, { get: (_target, key) => (key === 'then' ? undefined : () => null), has: () => true }));
vi.mock('@chap-blocks/ui', blocks);
vi.mock('@chap-blocks/ui/tables', blocks);

describe('seminar-models: the slide list', () => {
    // Importing the slides runs takeSlides, which throws on a title the source deck no longer has.
    // The charts the taken slides import expect a browser when they load; the test only needs the names to exist.
    // Loading the decks it takes from takes about 4 seconds alone and more when every test runs, so 30 seconds, not 5.
    it('builds, with a part for every slide and no title used twice', { timeout: 30_000 }, async () => {
        for (const name of ['Element', 'HTMLElement', 'Node']) if (!(name in globalThis)) vi.stubGlobal(name, class {});
        for (const name of ['document', 'localStorage']) if (!(name in globalThis)) vi.stubGlobal(name, anything());
        const { presentation } = await import('../slides');
        const titles = presentation.slides.map(slide => slide.title);
        expect(titles.length).toBeGreaterThanOrEqual(14);
        expect(new Set(titles).size).toBe(titles.length);
        for (const slide of presentation.slides.slice(2)) expect(slide.part).toBeTypeOf('number');
        expect(presentation.parts.every((_, part) => presentation.slides.some(slide => slide.part === part && slide.kind === 'section'))).toBe(true);
    });
});

describe('seminar-models: the forecast period by period', () => {
    it('orders periods across a new year and keeps the quantiles in order', () => {
        const rows = forecastByPeriod([
            ...[0.1, 0.25, 0.5, 0.75, 0.9].map((quantile, index) => ({ period: '2027W1', quantile, value: 10 + index })),
            ...[0.1, 0.25, 0.5, 0.75, 0.9].map((quantile, index) => ({ period: '2026W52', quantile, value: index })),
            { period: '2027W2', quantile: 0.5, value: 3 },
        ]);
        expect(rows.map(row => row.period)).toEqual(['2026W52', '2027W1']);
        expect(rows[1]).toMatchObject({ ahead: 2, low80: 10, low50: 11, median: 12, high50: 13, high80: 14 });
    });

    it('reads the forecast saved from Chap: one row per period it was made for', () => {
        const rows = forecastByPeriod(chap.data.forecast.entries);
        expect(rows).toHaveLength(chap.data.forecast.prediction.periods);
        for (const row of rows) expect([row.low80, row.low50, row.median, row.high50, row.high80]).toEqual([...[row.low80, row.low50, row.median, row.high50, row.high80]].sort((a, b) => a - b));
    });

    it('names periods and case numbers the way the slides say them', () => {
        expect(periodName('2026W46')).toBe('week 46, 2026');
        expect(periodName('202605')).toBe('May 2026');
        expect(periodTick('2027W01')).toBe('W1');
        expect(periodWord('2026W46')).toBe('week');
        expect(periodWord('202605')).toBe('month');
        expect(cases(3.884)).toBe('3.9');
        expect(cases(24.9)).toBe('25');
    });
});
