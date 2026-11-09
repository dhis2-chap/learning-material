import { describe, expect, it } from 'vitest';
import { GET, isAllowed } from '../chap-proxy';

const request = (path: string) => new Request(`https://example.org/api/chap-proxy?__chap_path=${encodeURIComponent(path)}`);

describe('chap proxy', () => {
    it('allows listing and loading datasets only', () => {
        expect(['v1/crud/datasets', 'v1/crud/datasets/12'].every(path => isAllowed(request(path)))).toBe(true);
        expect(['v1/crud/datasets/12/csv', 'v1/jobs', 'v1/crud/datasets/../jobs', 'v1/crud/datasets/%2e%2e', ''].some(path => isAllowed(request(path)))).toBe(false);
    });

    it('refuses other paths before contacting Chap', async () => {
        const response = await GET(request('v1/crud/configured-models'));
        expect(response.status).toBe(403);
    });
});
