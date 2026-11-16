import { Note } from '@learning-material/deck';
import { ChapBandWidths, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const NARROW = 'configurable_baseline_model:narrow';
const WIDE = 'configurable_baseline_model:wide';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));

const Example = () => (
    <div className="scoreboard-wrap">
        <table className="scoreboard">
            <thead>
                <tr><th scope="col">Week</th><th scope="col">Middle line said</th><th scope="col">Happened</th><th scope="col">Cases off</th></tr>
            </thead>
            <tbody>
                <tr><th scope="row">Week 10</th><td>120</td><td>160</td><td>40</td></tr>
                <tr><th scope="row">Week 11</th><td>90</td><td>80</td><td>10</td></tr>
                <tr><th scope="row">Week 12</th><td>60</td><td>60</td><td>0</td></tr>
                <tr><th scope="row">MAE</th><td colSpan={2} /><td><strong>(40 + 10 + 0) ÷ 3 ≈ 17 cases</strong></td></tr>
            </tbody>
        </table>
    </div>
);

export const presentation = metricGuide({
    slug: 'mae',
    metric: 'mae',
    title: 'MAE: cases off, on average',
    lede: 'Mean absolute error: how many cases the middle line was off, on average. The easiest metric to explain.',
    idea: {
        title: 'The average miss of the middle line',
        lede: 'For each forecast week, count how many cases the middle line was off. Then take the average.',
        body: (
            <>
                <Example />
                <Note>
                    Chap takes the <strong>middle line</strong> of the forecast (the median) for MAE, RMSE and MAPE. Too high and too low
                    count the same: 40 cases off is 40 cases off.
                </Note>
            </>
        ),
    },
    backtests,
    tryIt: {
        lede: 'The orange dot is what happened. Drag it, then change the band width. Does MAE care about the band?',
    },
    backtest: {
        lede: 'Lower is better. The average over every week and org unit the backtest forecast.',
        note: (
            <>
                {ARIMA} ({score(ARIMA, 'mae')}) and {MULTISTEP} ({score(MULTISTEP, 'mae')}) are close. Four configurations of
                configurable_baseline_model share one MAE, {score(NARROW, 'mae')}: they have the same middle line and differ only in the band.
            </>
        ),
    },
    trap: {
        title: 'MAE does not see the band',
        lede: 'Four configurations of configurable_baseline_model in Chap, from no band to a wide one. MAE stays the same, while coverage moves a lot. Read MAE next to a band metric.',
        body: <ChapBandWidths backtests={backtests} metrics={['mae', 'coverage_10_90']} />,
    },
    quiz: {
        question: `In Chap, ${NARROW} and ${WIDE} both have an MAE of ${score(NARROW, 'mae')}. What do you know?`,
        options: [
            { label: 'They are equally good forecasts.', explanation: `Not quite. MAE only reads the middle line. Their bands differ a lot: coverage ${score(NARROW, 'coverage_10_90')} against ${score(WIDE, 'coverage_10_90')}.` },
            { label: 'Their middle lines were equally close, on average.', correct: true, explanation: 'Yes. That is all MAE says. To judge the band, look at coverage, Winkler score or CRPS.' },
            { label: 'Both caught about 8 in 10 real values in their band.', explanation: 'That is coverage, a different metric. MAE ignores the band completely.' },
        ],
    },
    takeaways: [
        <>MAE is in <strong>cases</strong>: “on average, the forecast was about {Math.round(chapScore(backtests, ARIMA, 'mae'))} cases off per week”.</>,
        <>It reads only the <strong>middle line</strong>. The band does not change it.</>,
        <>Every case off counts the same, so one big miss is not punished extra. RMSE does that.</>,
        <>A number in cases means little alone: compare it with the <strong>baseline’s MAE</strong>.</>,
    ],
});
