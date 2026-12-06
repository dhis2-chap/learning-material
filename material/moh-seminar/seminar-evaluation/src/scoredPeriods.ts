// What part of the data a backtest with chap-core's default parameters forecasts and scores. From
// `train_test_generator` in chap_core/assessment/dataset_splitting.py: the first split point is
// `n_periods + (n_splits - 1) * stride` periods before the end, so with the defaults of `BacktestParamsBase`
// (chap_core/api_types.py: n_periods 3, n_splits 7, stride 1) the scored forecasts cover the last 3 + 6 × 1 = 9 periods.
// Kept apart from ShortDatasetPicture so the tests, which run in Node, can import it without the deck.

export const DEFAULT_PERIODS = 3;
export const DEFAULT_SPLITS = 7;
export const DEFAULT_STRIDE = 1;

/** How many periods at the end of the data a backtest forecasts and scores. */
export const scoredPeriods = (periods = DEFAULT_PERIODS, splits = DEFAULT_SPLITS, stride = DEFAULT_STRIDE) => periods + (splits - 1) * stride;
