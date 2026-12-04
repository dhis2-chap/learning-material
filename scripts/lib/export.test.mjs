import { describe, expect, it } from 'vitest';
import { pickPresentations } from './export.mjs';

const presentation = (collection, slug) => ({ collection, slug, path: `${collection}/${slug}` });
const collections = [
    { slug: 'presentations', presentations: [presentation('presentations', 'session-1'), presentation('presentations', 'session-2')] },
    { slug: 'metrics', presentations: [presentation('metrics', 'crps')] },
    { slug: 'quiz', presentations: [] },
];

describe('pickPresentations', () => {
    it('finds presentations by slug, by <collection>/<slug> and whole collections, each once', () => {
        expect(pickPresentations(collections, ['session-2']).map(item => item.path)).toEqual(['presentations/session-2']);
        expect(pickPresentations(collections, ['material/metrics/crps/']).map(item => item.path)).toEqual(['metrics/crps']);
        expect(pickPresentations(collections, ['material\\metrics\\crps\\']).map(item => item.path)).toEqual(['metrics/crps']);
        expect(pickPresentations(collections, ['presentations', 'session-1']).map(item => item.slug)).toEqual(['session-1', 'session-2']);
    });

    it('is every presentation with --all', () => {
        expect(pickPresentations(collections, [], true)).toHaveLength(3);
    });

    it('fails on a name it does not know, listing what there is', () => {
        expect(() => pickPresentations(collections, ['session-9'])).toThrow(/No presentation or collection "session-9"[\s\S]*metrics: crps[\s\S]*quiz: \(empty\)/);
    });
});
