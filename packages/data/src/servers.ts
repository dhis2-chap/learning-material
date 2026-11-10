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
