import { i18n } from '@learning-material/deck';
import { scoredPeriods } from './scoredPeriods';

export { DEFAULT_PERIODS, DEFAULT_SPLITS, DEFAULT_STRIDE, scoredPeriods } from './scoredPeriods';

// A schematic, not data: two years of monthly periods, with the part of them a backtest with chap-core's default
// parameters forecasts and scores (see ./scoredPeriods.ts).

const MONTHS = 24;
const CELL = 36;
const GAP = 4;
const TOP = 34;
const WIDTH = MONTHS * (CELL + GAP) - GAP;
const TRAINING = '#c9d6e8';
const SCORED = '#f0a04b';

export const ShortDatasetPicture = () => {
    const scored = scoredPeriods();
    const x = (index: number) => index * (CELL + GAP);
    const firstScored = MONTHS - scored;
    return (
        <svg viewBox={`0 0 ${WIDTH} ${TOP + CELL + 40}`} role="img" aria-label={i18n.t('Two years of monthly data. Only the last {{months}} months are forecast and scored.', { months: scored })} style={{ width: '100%', maxWidth: 1100, display: 'block', margin: '8px auto 16px' }}>
            <text x={0} y={22} fontSize={22} fill="currentColor">{i18n.t('Two years of monthly data')}</text>
            {Array.from({ length: MONTHS }, (_, index) => (
                <rect key={index} x={x(index)} y={TOP} width={CELL} height={CELL} rx={4} fill={index >= firstScored ? SCORED : TRAINING} />
            ))}
            <text x={x(0)} y={TOP + CELL + 30} fontSize={22} fill="currentColor">{i18n.t('Only trained on')}</text>
            <text x={x(firstScored)} y={TOP + CELL + 30} fontSize={22} fontWeight={600} fill="currentColor">{i18n.t('Forecast and scored: {{months}} months', { months: scored })}</text>
        </svg>
    );
};
