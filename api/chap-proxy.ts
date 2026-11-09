// The Vercel function behind /chap-api/*. The proxy logic (path validation, server-side token) is chap-blocks',
// kept in sync through the submodule. The method exports must be declared here: Vercel finds them statically.
import { proxyChapRequest } from '../vendor/chap-blocks/api/chap-proxy.js';

function handle(request: Request) {
    return proxyChapRequest(request, { origin: process.env.CHAP_API_ORIGIN, token: process.env.CHAP_API_TOKEN });
}
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
