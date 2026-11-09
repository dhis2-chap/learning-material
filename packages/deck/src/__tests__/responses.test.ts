import { describe, expect, it } from 'vitest';
import { cleanSessionCode } from '../responses';

describe('session codes', () => {
    it('are upper case letters, digits and hyphens, as the answers service expects', () => {
        expect(cleanSessionCode(' mw 2026/11 ')).toBe('MW-2026-11');
        expect(cleanSessionCode('--a--')).toBe('A');
        expect(cleanSessionCode('x'.repeat(40))).toHaveLength(32);
    });
});
