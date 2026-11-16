import { Card, Cards, Note } from '@learning-material/deck';
import { MissesPlayground, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));
/** RMSE ÷ MAE for every backtest, lowest and highest. */
const ratios = backtests.map(item => (item.metrics.rmse ?? Number.NaN) / (item.metrics.mae ?? Number.NaN)).filter(Number.isFinite);
const [lowRatio, highRatio] = [Math.min(...ratios), Math.max(...ratios)].map(value => value.toFixed(1));

export const presentation = metricGuide({
    slug: 'rmse',
    metric: 'rmse',
    title: 'RMSE: when big misses matter more',
    lede: 'Root mean squared error squares each miss before averaging, so one missed outbreak weighs more than many small misses.',
    idea: {
        title: 'Square the misses first',
        lede: 'Square each miss, take the average, then the square root. The result is back in cases, but big misses count much more.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="Four weeks off by 10, 10, 10 and 50">
                        <p><strong>MAE:</strong> (10 + 10 + 10 + 50) ÷ 4 = <strong>20 cases</strong></p>
                        <p><strong>RMSE:</strong> √((100 + 100 + 100 + 2 500) ÷ 4) ≈ <strong>26 cases</strong></p>
                    </Card>
                    <Card title="Why squaring matters">
                        <p>A miss of 50 is five times a miss of 10, but its square is <strong>25 times</strong> as big.</p>
                        <p>So RMSE grows fast when one week is far off, such as a missed outbreak peak.</p>
                    </Card>
                </Cards>
                <Note>Like MAE, Chap computes RMSE from the <strong>middle line</strong> (the median) of the forecast.</Note>
            </>
        ),
    },
    backtests,
    tryIt: {
        lede: 'Five ordinary weeks and one you control. Make the last miss bigger and compare the two numbers.',
        view: <MissesPlayground unit="week" />,
    },
    backtest: {
        lede: 'Lower is better. RMSE is never below MAE; the bigger the gap, the more uneven the misses.',
        note: (
            <>
                Here RMSE is {lowRatio} to {highRatio} times MAE for every configured model: a few forecasts, in some org units and
                weeks, were missed by much more than the rest. {ARIMA}: MAE {score(ARIMA, 'mae')}, RMSE {score(ARIMA, 'rmse')}.
            </>
        ),
    },
    trap: {
        title: 'RMSE and MAE can tell different stories',
        lede: 'The two best models in this backtest are close. MAE puts one first, RMSE the other.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="MAE">
                        <p>{ARIMA} <strong>{score(ARIMA, 'mae')}</strong> · {MULTISTEP} <strong>{score(MULTISTEP, 'mae')}</strong></p>
                        <p>{ARIMA}’s middle line is a little closer on average.</p>
                    </Card>
                    <Card title="RMSE">
                        <p>{ARIMA} <strong>{score(ARIMA, 'rmse')}</strong> · {MULTISTEP} <strong>{score(MULTISTEP, 'rmse')}</strong></p>
                        <p>But {MULTISTEP}’s biggest misses weigh a little less.</p>
                    </Card>
                </Cards>
                <Note>
                    Which matters more depends on the decision. For early warning, one missed outbreak is often worse than many small misses,
                    and RMSE says so. For planning routine stock, MAE is the easier number to read.
                </Note>
            </>
        ),
    },
    quiz: {
        question: 'A model’s RMSE is much bigger than its MAE. What does that tell you?',
        options: [
            { label: 'A few forecasts were missed by much more than the rest.', correct: true, explanation: 'Yes. Squaring makes the largest misses dominate, so a big gap means the misses were uneven.' },
            { label: 'The model always forecasts too high.', explanation: 'No. RMSE, like MAE, treats too high and too low the same. It says nothing about the direction.' },
            { label: 'The model’s band is too narrow.', explanation: 'No. RMSE reads only the middle line, not the band. Look at coverage for that.' },
        ],
    },
    takeaways: [
        <>RMSE is in cases, like MAE, but <strong>big misses count much more</strong>.</>,
        <>It is never below MAE. A <strong>large gap</strong> between them means a few forecasts were far off.</>,
        <>RMSE and MAE can <strong>rank models differently</strong>. Decide which kind of error matters for the decision.</>,
        <>It reads only the middle line. Chap uses the median for it.</>,
    ],
});
