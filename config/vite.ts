import type { ClientRequest, IncomingMessage } from 'node:http';
import { networkInterfaces } from 'node:os';
import { loadEnv, type ConfigEnv, type UserConfig, type UserConfigFnObject } from 'vite';
import { chapServerUrl } from '../packages/data/src/snapshot.ts';
import { chapAppConfig } from '../vendor/chap-blocks/deploy/vite-app.config';
import { editTextPlugin } from './edit-text';

/**
 * Vite settings for one presentation. Reuses chap-blocks' app config (React, the /chap-api
 * development proxy, map-library hints, deduped React) so blocks behave as in chap-blocks. /chap-api goes to Chap Core
 * master on climate-demo unless `CHAP_PROXY_TARGET` names another server (`stable`, `local` or a url).
 * `base: './'` lets the same build run at `/<slug>/` on NREC or any static host.
 * In development, /quiz-api goes to the answers service started with `pnpm quiz-api`, and slide text can be edited
 * in the browser (see `edit-text.ts`). With `--host`, the QR codes of live questions use this computer's wifi address.
 */
const REPO = new URL('..', import.meta.url).pathname;
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

type Interfaces = ReturnType<typeof networkInterfaces>;

/** Virtual machines, containers and VPNs: their addresses are not reachable from a phone on the wifi. */
const VIRTUAL = /^(bridge|docker|br-|veth|vmnet|vboxnet|virbr|utun|tun|tap|awdl|llw|zt|tailscale)/;

/**
 * This computer's address on the wifi, when the dev server was started with `--host` (`pnpm dev --host`). Live
 * questions put it in the QR code, so phones on the same wifi can open the page; 127.0.0.1 would be the phone itself.
 * `LIVE_HOST=<address>` picks one by hand when the guess is wrong.
 */
export const lanAddress = (argv = process.argv, interfaces: Interfaces = networkInterfaces(), override = process.env.LIVE_HOST) => {
    if (!argv.some(arg => arg === '--host' || arg.startsWith('--host='))) return null;
    if (override) return override;
    const candidates = Object.entries(interfaces)
        .filter(([name]) => !VIRTUAL.test(name))
        .flatMap(([name, items]) => (items ?? []).map(item => ({ name, ...item })))
        .filter(item => item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.'));
    // Wifi and ethernet first (en0 on a Mac, wlan0 or eth0 on Linux).
    const physical = candidates.find(item => /^(en|wl|eth)/.test(item.name));
    return (physical ?? candidates[0])?.address ?? null;
};

export const presentationConfig = ({ port, extend }: { port: number; extend?: Partial<UserConfig> }) => {
    const config = chapAppConfig({ port, extend: { base: './', ...extend } }) as UserConfigFnObject;
    return (env: ConfigEnv) => {
        const resolved = config(env) as UserConfig;
        // The repository's .env, then the presentation's .env.local. The token is added here, on the dev server, so it
        // never reaches the browser; a token typed into the data switch wins. Only reads from this computer get it:
        // with `--host` the server is open to the wifi, and phones there must not act on Chap with the team's token.
        const chapEnv = { ...loadEnv(env.mode, REPO, ''), ...loadEnv(env.mode, process.cwd(), '') };
        const chapApi = {
            ...(resolved.server?.proxy?.['/chap-api'] as object),
            target: chapServerUrl(chapEnv.CHAP_PROXY_TARGET || undefined),
            configure: (server: { on: (event: 'proxyReq', listener: (request: ClientRequest, incoming: IncomingMessage) => void) => void }) =>
                server.on('proxyReq', (request, incoming) => {
                    const local = LOOPBACK.has(incoming.socket.remoteAddress ?? '');
                    const read = incoming.method === 'GET' || incoming.method === 'HEAD';
                    if (chapEnv.CHAP_TOKEN && local && read && !request.getHeader('authorization')) request.setHeader('Authorization', `Bearer ${chapEnv.CHAP_TOKEN}`);
                }),
        };
        const proxy = { ...resolved.server?.proxy, '/chap-api': chapApi, '/quiz-api': { target: process.env.QUIZ_API_TARGET ?? 'http://127.0.0.1:8787', changeOrigin: true } };
        const define = { ...resolved.define, __LIVE_LAN_HOST__: JSON.stringify(env.command === 'serve' ? lanAddress() : null) };
        return { ...resolved, define, plugins: [...(resolved.plugins ?? []), editTextPlugin()], server: { ...resolved.server, proxy } };
    };
};
