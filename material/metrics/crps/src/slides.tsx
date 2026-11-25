import { Card, Cards, Note } from '@learning-material/deck';
import { ScaleComparison, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const BASELINE = 'configurable_baseline_model:baseline';
const POINT = 'configurable_baseline_model:point';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));
const better = Math.round((1 - chapScore(backtests, ARIMA, 'crps_log1p') / chapScore(backtests, BASELINE, 'crps_log1p')) * 100);

export const presentation = metricGuide({
    slug: 'crps',
    metric: 'crps_log1p',
    title: 'CRPS: scoring the whole forecast',
    lede: 'CRPS (log1p) scores all the predicted values of a forecast, not only the middle line, on a scale where every district counts the same.',
    idea: {
        title: 'One score for the whole forecast',
        lede: 'CRPS compares the whole forecast, every predicted value (sample), with what happened. The band is a picture of those values. It rewards putting the weight close to the real value.',
        body: (
            <>
                <Cards>
                    <Card title="Close and sharp">
                        <p>The middle line is near the real value and the band is narrow. <strong>Low score</strong>: best.</p>
                    </Card>
                    <Card title="Close but vague">
                        <p>Near the real value, but the band is wide: it hedged. <strong>Medium score.</strong></p>
                    </Card>
                    <Card title="Far off and sure">
                        <p>A narrow band in the wrong place. <strong>High score</strong>: worst.</p>
                    </Card>
                </Cards>
                <Note>
                    A forecast with one single value scores its plain miss: CRPS is then the same as MAE. Chap computes CRPS on{' '}
                    <strong>log(1 + cases)</strong>, from the model’s forecast samples. The next slide uses the five quantiles drawn on
                    the chart, so its numbers are close to Chap’s, not identical.
                </Note>
            </>
        ),
    },
    backtests,
    tryIt: {
        lede: 'The score is lowest near the middle line. Change the band width: near the middle a narrow band wins; far away a wide one does.',
    },
    backtest: {
        lede: 'Lower is better. Chap lists CRPS (log1p) first among the headline metrics, so it decides the ranking first.',
        note: (
            <>
                {ARIMA} scores best ({score(ARIMA, 'crps_log1p')}), just ahead of {MULTISTEP} ({score(MULTISTEP, 'crps_log1p')}).
                The point configuration has no band, so its CRPS on cases is its MAE: {score(POINT, 'crps')} and{' '}
                {score(POINT, 'mae')}.
            </>
        ),
    },
    trap: {
        title: 'A score without a unit',
        lede: 'On log(1 + cases), a forecast 50% too low scores about the same in a small and a large district. In cases, the large one would count ten times as much.',
        body: (
            <>
                <ScaleComparison metric="crps_log1p" />
                <Note>
                    That is why scores can be averaged fairly over many districts. But “CRPS {score(ARIMA, 'crps_log1p')}” is not{' '}
                    {Math.round(chapScore(backtests, ARIMA, 'crps_log1p') * 100)} cases or a percentage: compare it with the baseline’s CRPS
                    on the same data.
                </Note>
            </>
        ),
    },
    quiz: {
        question: `One model scores CRPS (log1p) ${score(ARIMA, 'crps_log1p')}. The baseline, seasonal shift persistence, scores ${score(BASELINE, 'crps_log1p')} on the same data. Which is true?`,
        options: [
            { label: 'The model is better than the baseline.', correct: true, explanation: `Yes. Lower is better, so ${score(ARIMA, 'crps_log1p')} beats ${score(BASELINE, 'crps_log1p')}: about ${better}% better.` },
            { label: 'The baseline is better: its score is higher.', explanation: 'No. For CRPS, lower is better.' },
            { label: `The model is ${Math.round(chapScore(backtests, ARIMA, 'crps_log1p') * 100)} cases off.`, explanation: 'No. CRPS (log1p) has no unit: it is not cases. Compare it with the baseline’s score instead.' },
        ],
    },
    takeaways: [
        <>CRPS scores the <strong>whole forecast</strong>: all the predicted values, not only the middle line.</>,
        <>It rewards a forecast that is <strong>close and sharp</strong>, and punishes one that is sure and wrong.</>,
        <>Chap computes it on <strong>log(1 + cases)</strong>: no unit, and districts of any size count alike.</>,
        <>Read it <strong>against the baseline</strong>: “{better}% better than the baseline”.</>,
    ],
});
