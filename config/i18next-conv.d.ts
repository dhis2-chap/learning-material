// i18next-conv ships no types; only what config/translations.ts uses.
declare module 'i18next-conv' {
    export function gettextToI18next(language: string, source: string, options?: { skipUntranslated?: boolean; ctxSeparator?: string }): Promise<string>;
}
