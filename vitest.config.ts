import { defineConfig } from 'vitest/config';
export default defineConfig({
    test: { include: ['packages/**/*.test.{ts,tsx}', 'material/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs', 'api/**/*.test.ts', 'server/**/*.test.ts', 'config/**/*.test.ts'], exclude: ['**/node_modules/**'] },
});
