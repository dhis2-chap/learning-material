import type { ClientRequest, IncomingMessage } from 'node:http';
import { networkInterfaces } from 'node:os';
import { loadEnv, type ConfigEnv, type UserConfig, type UserConfigFnObject } from 'vite';
import { fileURLToPath } from 'node:url';
import { chapConnection } from '../packages/data/src/servers.ts';
import { chapAppConfig } from '../vendor/chap-blocks/deploy/vite-app.config';
import { editTextPlugin } from './edit-text';
import { languagesOf, siteLanguage, translatePlugin } from './i18n/plugin';

/**
 * Vite settings for one presentation. Reuses chap-blocks' app config (React, the /chap-api
 * development proxy, map-library hints, deduped React) so blocks behave as in chap-blocks. /chap-api goes to Chap Core
 * master on climate-demo unless `CHAP_PROXY_TARGET` names another server (`stable`, `local` or a url).
 * `base: './'` lets the same build run at `/<slug>/` on NREC or any static host.
 * In development, /quiz-api goes to the answers service started with `pnpm quiz-api`, and slide text can be edited
 * in the browser (see `edit-text.ts`). With `--host`, the QR codes of live questions use this computer's wifi address.
 */
const REPO = fileURLToPath(new URL('..', import.meta.url));
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

type Incoming = Pick<IncomingMessage, 'method' | 'headers'> & { socket: { remoteAddress?: string } };

/**
 * Whether the dev proxy adds the Chap token to a request: only reads, only from this computer (with `--host` phones on
 * the wifi reach the server too), and only from the deck itself, not from another website open in the same browser
 * (which would send a cross-site `Sec-Fetch-Site` or a foreign `Origin`).
 */
export const addsChapToken = (incoming: Incoming) => {
    if (incoming.method !== 'GET' && incoming.method !== 'HEAD') return false;
    if (!LOOPBACK.has(incoming.socket.remoteAddress ?? '')) return false;
    const site = incoming.headers['sec-fetch-site'];
    if (site && site !== 'same-origin' && site !== 'none') return false;
    const origin = incoming.headers.origin;
    if (origin && URL.canParse(origin) && new URL(origin).host !== incoming.headers.host) return false;
    return !origin || URL.canParse(origin);
};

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
        // The server and its token come from the repository's .env (or the shell), the same place `pnpm snapshot`
        // reads, so live and saved data come from one server. The token is added here, on the dev server, so it never
        // reaches the browser; a token typed into the data switch wins. See `addsChapToken` for which requests get it.
        const { server: chapTarget, token: chapToken } = chapConnection(loadEnv(env.mode, REPO, ''));
        const chapApi = {
            ...(resolved.server?.proxy?.['/chap-api'] as object),
            target: chapTarget,
            configure: (server: { on: (event: 'proxyReq', listener: (request: ClientRequest, incoming: IncomingMessage) => void) => void }) =>
                server.on('proxyReq', (request, incoming) => {
                    if (chapToken && addsChapToken(incoming) && !request.getHeader('authorization')) request.setHeader('Authorization', `Bearer ${chapToken}`);
                }),
        };
        const proxy = { ...resolved.server?.proxy, '/chap-api': chapApi, '/quiz-api': { target: process.env.QUIZ_API_TARGET ?? 'http://127.0.0.1:8787', changeOrigin: true } };
        // `SITE_LANG=fr` builds (or serves) the deck in that language: see i18n/plugin.ts. The deck links to its other
        // languages when it is built on its own, from its own folder; `pnpm dev` serves one language at a time.
        const lang = siteLanguage();
        const define = {
            ...resolved.define,
            __LIVE_LAN_HOST__: JSON.stringify(env.command === 'serve' ? lanAddress() : null),
            __SITE_LANG__: JSON.stringify(lang ?? null),
            __SITE_LANGS__: JSON.stringify(env.command === 'build' ? languagesOf(process.cwd()) : []),
        };
        // Text is edited in the English source, so "Edit text" is off while another language is shown.
        const plugins = [...(resolved.plugins ?? []), ...(lang ? [translatePlugin(lang)] : [editTextPlugin()])];
        return { ...resolved, define, plugins, server: { ...resolved.server, proxy } };
    };
};
