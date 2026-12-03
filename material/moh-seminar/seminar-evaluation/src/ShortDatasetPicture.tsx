// A schematic, not data: two years of monthly periods, with the part of them a backtest with chap-core's default
// parameters forecasts and scores. From `train_test_generator` in chap_core/assessment/dataset_splitting.py: the first
// split point is `n_periods + (n_splits - 1) * stride` periods before the end, so with the defaults of
// `BacktestParamsBase` (chap_core/api_types.py: n_periods 3, n_splits 7, stride 1) the scored forecasts cover the last
// 3 + 6 × 1 = 9 periods.

export const DEFAULT_PERIODS = 3;
export const DEFAULT_SPLITS = 7;
export const DEFAULT_STRIDE = 1;

/** How many periods at the end of the data a backtest forecasts and scores. */
export const scoredPeriods = (periods = DEFAULT_PERIODS, splits = DEFAULT_SPLITS, stride = DEFAULT_STRIDE) => periods + (splits - 1) * stride;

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
        <svg viewBox={`0 0 ${WIDTH} ${TOP + CELL + 40}`} role="img" aria-label={`Two years of monthly data. Only the last ${scored} months are forecast and scored.`} style={{ width: '100%', maxWidth: 1100, display: 'block', margin: '8px auto 16px' }}>
            <text x={0} y={22} fontSize={22} fill="currentColor">Two years of monthly data</text>
            {Array.from({ length: MONTHS }, (_, index) => (
                <rect key={index} x={x(index)} y={TOP} width={CELL} height={CELL} rx={4} fill={index >= firstScored ? SCORED : TRAINING} />
            ))}
            <text x={x(0)} y={TOP + CELL + 30} fontSize={22} fill="currentColor">Only trained on</text>
            <text x={x(firstScored)} y={TOP + CELL + 30} fontSize={22} fontWeight={600} fill="currentColor">Forecast and scored: {scored} months</text>
        </svg>
    );
};
