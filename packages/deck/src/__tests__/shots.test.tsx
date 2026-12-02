import { describe, expect, it } from 'vitest';
import { isImage, shot, shotAt } from '../Slides';

describe('Feature shots', () => {
    const keys = ['token', 'settings', 'fetch'];
    const points = [shot('token', 'Create a token'), shot('settings', 'Add the connection'), 'Add the template', shot('fetch', 'Fetch')];

    it('shows the picture the last point up to the step named', () => {
        expect(shotAt(keys, points, 0)).toBe('token');
        expect(shotAt(keys, points, 1)).toBe('settings');
        expect(shotAt(keys, points, 2)).toBe('settings');
        expect(shotAt(keys, points, 3)).toBe('fetch');
    });

    it('shows the first picture until a point names one', () => {
        expect(shotAt(keys, ['Intro', shot('fetch', 'Fetch')], 0)).toBe('token');
        expect(shotAt(keys, ['Intro', shot('fetch', 'Fetch')], 1)).toBe('fetch');
        expect(shotAt([], ['Intro'], 0)).toBeUndefined();
    });

    it('tells screenshots from recordings', () => {
        expect(isImage('/assets/setup-1a2b3c.png')).toBe(true);
        expect(isImage('/assets/setup.JPG?v=2')).toBe(true);
        expect(isImage('data:image/png;base64,AAAA')).toBe(true);
        expect(isImage('/assets/signal-review-1a2b3c.mp4')).toBe(false);
    });
});
