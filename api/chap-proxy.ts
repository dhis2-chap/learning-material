// The Vercel function behind /chap-api/*, using chap-blocks' proxy (path validation, server-side token).
// Read-only on purpose: slides only list and load datasets, and the shared token must not allow anything else.
import { PATH_PARAM, proxyChapRequest } from '../vendor/chap-blocks/api/chap-proxy.js';

const ALLOWED = /^\/?v1\/crud\/datasets(\/\d+)?\/?$/;

export const isAllowed = (request: Request) => ALLOWED.test(new URL(request.url).searchParams.get(PATH_PARAM) ?? '');

export function GET(request: Request) {
    if (!isAllowed(request)) return Response.json({ detail: 'Not available through this proxy' }, { status: 403 });
    return proxyChapRequest(request, { origin: process.env.CHAP_API_ORIGIN, token: process.env.CHAP_API_TOKEN });
}
