import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scoredPeriods } from '../scoredPeriods';

// The deck's blocks need a browser to be imported (chap-blocks pulls in DHIS2 UI and maps), and the tests here run in
// Node. So this reads the sources as text: every title this deck takes from another presentation must be written in
// that presentation's sources. `takeSlides` itself fails in the browser on a title that is gone.
const material = join(import.meta.dirname, '../../../..');
const SOURCES: Record<string, string> = {
    session1: 'presentations/session-1',
    session2: 'presentations/session-2',
    session3: 'presentations/session-3',
    metricsTogether: 'metrics/metrics-together',
};

const filesUnder = (folder: string): string[] =>
    readdirSync(folder).flatMap(name => {
        const path = join(folder, name);
        if (statSync(path).isDirectory()) return filesUnder(path);
        return /\.tsx?$/.test(name) ? [path] : [];
    });
const sourceOf = (deck: string) => filesUnder(join(material, SOURCES[deck], 'src')).map(path => readFileSync(path, 'utf8')).join('\n');

const slides = readFileSync(join(import.meta.dirname, '../slides.tsx'), 'utf8');
const taken = [...slides.matchAll(/takeSlides\((\w+), \[([^\]]+)\], \d\)/g)].flatMap(([, deck, titles]) =>
    [...titles.matchAll(/'([^']+)'/g)].map(([, title]) => ({ deck, title })),
);

describe('seminar-evaluation', () => {
    it('takes slides only by titles their presentations have', () => {
        expect(taken.length).toBeGreaterThanOrEqual(10);
        for (const { deck, title } of taken) {
            expect(SOURCES[deck], `unknown presentation ${deck}`).toBeDefined();
            expect(sourceOf(deck).includes(`'${title}'`), `${deck} has no slide titled "${title}"`).toBe(true);
        }
    });

    it('has no title twice', () => {
        const own = [...slides.matchAll(/^\s+title: (?:N_\()?'([^']+)'/gm)].map(([, title]) => title);
        const titles = [...own, ...taken.map(item => item.title)];
        expect(new Set(titles).size).toBe(titles.length);
    });

    // chap-core's defaults: 3 periods ahead, 7 split points, one period apart (the slide 'What a short dataset limits').
    it('says how many periods a default backtest scores', () => {
        expect(scoredPeriods()).toBe(9);
        expect(scoredPeriods(3, 12, 1)).toBe(14);
    });
});
