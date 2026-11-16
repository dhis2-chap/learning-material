import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// What a slide reads is checked by the types (`needs` names CHAP_REQUESTS); this checks where the numbers come from.
const src = join(import.meta.dirname, '..');

describe('the slide library', () => {
    it('never uses the made-up data', () => {
        for (const file of readdirSync(src).filter(name => /\.tsx?$/.test(name))) {
            expect(readFileSync(join(src, file), 'utf8'), file).not.toMatch(/SYNTHETIC_/);
        }
    });
});
