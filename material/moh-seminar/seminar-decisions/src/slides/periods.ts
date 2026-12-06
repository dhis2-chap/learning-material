import { i18n } from '@learning-material/deck/i18n';

/** `2026W48` as "W48" for an axis, and as "week 48 of 2026" in a sentence. Other period ids are shown as they are. */
const parts = (period: string) => /^(\d{4})W(\d{1,2})$/.exec(period);

export const shortWeek = (period: string) => {
    const match = parts(period);
    return match ? i18n.t('W{{week}}', { week: Number(match[2]) }) : period;
};

export const longWeek = (period: string) => {
    const match = parts(period);
    return match ? i18n.t('week {{week}} of {{year}}', { week: Number(match[2]), year: match[1] }) : period;
};
