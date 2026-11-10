import type { ConfigEnv, UserConfig, UserConfigFnObject } from 'vite';
import { chapAppConfig } from '../vendor/chap-blocks/deploy/vite-app.config';
import { editTextPlugin } from './edit-text';

/**
 * Vite settings for one presentation. Reuses chap-blocks' app config (React, the /chap-api
 * development proxy, map-library hints, deduped React) so blocks behave as in chap-blocks.
 * `base: './'` lets the same build run at `/<slug>/` on Vercel, NREC or any static host.
 * In development, /quiz-api goes to the answers service started with `pnpm quiz-api`, and slide text can be edited
 * in the browser (see `edit-text.ts`).
 */
export const presentationConfig = ({ port, extend }: { port: number; extend?: Partial<UserConfig> }) => {
    const config = chapAppConfig({ port, extend: { base: './', ...extend } }) as UserConfigFnObject;
    return (env: ConfigEnv) => {
        const resolved = config(env) as UserConfig;
        const proxy = { ...resolved.server?.proxy, '/quiz-api': { target: process.env.QUIZ_API_TARGET ?? 'http://127.0.0.1:8787', changeOrigin: true } };
        return { ...resolved, plugins: [...(resolved.plugins ?? []), editTextPlugin()], server: { ...resolved.server, proxy } };
    };
};
