/** The Chap Core servers presentations take data from. `master` is the default. */
export const CHAP_SERVERS = {
    master: 'https://climate-demo.dhis2.org/chap/master',
    stable: 'https://climate-demo.dhis2.org/chap/stable',
    local: 'http://localhost:8000',
} as const;

export type ChapServerName = keyof typeof CHAP_SERVERS;

/** A server name (`master`, `stable`, `local`) or a url; nothing means master. */
export const chapServerUrl = (server?: string) =>
    (server ? (CHAP_SERVERS[server as ChapServerName] ?? server) : CHAP_SERVERS.master).replace(/\/+$/, '');

/**
 * The server to use and its token. `.env` names one server (`CHAP_PROXY_TARGET`) and the token for it (`CHAP_TOKEN`);
 * the token goes only to that server. Another server (`--server`) gets no token, so a token never reaches a server or
 * url it was not made for.
 */
export const chapConnection = (env: { CHAP_PROXY_TARGET?: string; CHAP_TOKEN?: string }, override?: string) => {
    const configured = chapServerUrl(env.CHAP_PROXY_TARGET || undefined);
    const server = override ? chapServerUrl(override) : configured;
    return { server, token: server === configured ? env.CHAP_TOKEN || undefined : undefined };
};
