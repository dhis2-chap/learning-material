/// <reference types="vite/client" />

/** In `pnpm dev --host`: this computer's wifi address, for QR codes phones can open. Null otherwise. */
declare const __LIVE_LAN_HOST__: string | null;

/** The language this deck was built in (`SITE_LANG=fr`, see config/i18n), or null for English. */
declare const __SITE_LANG__: string | null;
/** The languages this presentation is translated into (`languages` in presentation.yaml). Empty in `pnpm dev`. */
declare const __SITE_LANGS__: string[];
