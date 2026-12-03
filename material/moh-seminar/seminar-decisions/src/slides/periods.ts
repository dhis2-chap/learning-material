/** `2026W48` as "W48" for an axis, and as "week 48 of 2026" in a sentence. Other period ids are shown as they are. */
const parts = (period: string) => /^(\d{4})W(\d{1,2})$/.exec(period);

export const shortWeek = (period: string) => {
    const match = parts(period);
    return match ? `W${Number(match[2])}` : period;
};

export const longWeek = (period: string) => {
    const match = parts(period);
    return match ? `week ${Number(match[2])} of ${match[1]}` : period;
};
