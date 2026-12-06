import { defineConfig } from 'vitest/config';
import { translationsPlugin } from './config/translations';
export default defineConfig({
    // The deck imports en.pot (packages/deck/src/i18n.ts), as the presentations' Vite config lets it.
    plugins: [translationsPlugin()],
    test: { include: ['packages/**/*.test.{ts,tsx}', 'material/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs', 'server/**/*.test.ts', 'config/**/*.test.ts'], exclude: ['**/node_modules/**'] },
});
