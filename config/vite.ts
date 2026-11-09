import type { UserConfig } from 'vite';
import { chapAppConfig } from '../vendor/chap-blocks/deploy/vite-app.config';

/**
 * Vite settings for one presentation. Reuses chap-blocks' app config (React, the /chap-api
 * development proxy, map-library hints, deduped React) so blocks behave as in chap-blocks.
 * `base: './'` lets the same build run at `/<slug>/` on Vercel, NREC or any static host.
 */
export const presentationConfig = ({ port, extend }: { port: number; extend?: Partial<UserConfig> }) =>
    chapAppConfig({ port, extend: { base: './', ...extend } });
