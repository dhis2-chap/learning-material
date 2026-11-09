import tseslint from 'typescript-eslint';
import globals from 'globals';
export default tseslint.config({ ignores: ['**/dist/**', 'site/**', 'vendor/**', 'templates/**'] }, {
    files: ['**/*.{ts,tsx,js,mjs}'], languageOptions: { parser: tseslint.parser, globals: { ...globals.browser, ...globals.node } },
    plugins: { '@typescript-eslint': tseslint.plugin }, rules: { 'no-debugger': 'error', 'no-constant-condition': 'error' },
});
