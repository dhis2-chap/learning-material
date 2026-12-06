// From the playground's own file, not the package's front door: that one also loads Chap's charts, which only run in a browser.
import { ErrorsPlayground, RegressionMetricPlayground, type RegressionSetting } from '@learning-material/teaching/metric-playground';
import type { MetricId } from '@learning-material/teaching';
import { N_ } from '@learning-material/deck';
import { COUNTRY_ERRORS } from '../data';
import { ALL_FIT, crpsNormal, SAMPLE_AT, SAMPLES } from '../more';

// The metrics of this session, each on one slide where the real value can be moved: the metric playgrounds of the
// metric guides (packages/teaching), set up for a prediction from the line instead of a forecast in Chap. The
// prediction is the one the session samples from: the value on the line for a new season at SAMPLE_AT degrees, with
// the ranges the normal distribution gives from the spread of the training errors.

const Z80 = 1.2816;
const Z50 = 0.6745;
const PREDICTION: RegressionSetting = {
    forecast: {
        quantile_low: SAMPLES.middle - Z80 * ALL_FIT.sd,
        quantile_mid_low: SAMPLES.middle - Z50 * ALL_FIT.sd,
        median: SAMPLES.middle,
        quantile_mid_high: SAMPLES.middle + Z50 * ALL_FIT.sd,
        quantile_high: SAMPLES.middle + Z80 * ALL_FIT.sd,
    },
    axisMax: 80,
    ticks: [0, 20, 40, 60, 80],
    digits: 1,
    unit: N_('cases per 1,000'),
    observed: Math.round(SAMPLES.middle + 1.6 * ALL_FIT.sd),
    // The ranges are those of a normal distribution, so its CRPS has a formula: the same one the scores of the session use.
    crps: (forecast, observed) => crpsNormal(forecast.median, (forecast.quantile_high - forecast.median) / Z80, observed),
};
/** The temperature of the new season the prediction is for. */
export const TRY_AT = SAMPLE_AT;

/** One metric for one prediction from the line: move the real value and the width of the ranges. */
export const MetricTry = ({ metric }: { metric: MetricId }) => <RegressionMetricPlayground metric={metric} setting={PREDICTION} />;

const SIZES = COUNTRY_ERRORS.map(Math.abs).sort((a, b) => a - b);
/** The errors of the line for the seasons, smallest first: change the largest and watch MAE and RMSE. */
export const ErrorsTry = () => <ErrorsPlayground errors={SIZES} max={Math.ceil((SIZES[SIZES.length - 1] * 1.5) / 5) * 5} unit={N_('cases per 1,000')} />;
