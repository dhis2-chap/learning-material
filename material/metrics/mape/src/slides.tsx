import { Card, Cards, Note } from '@learning-material/deck';
import { backtestOfModel, chapScore, formatChapScore, logBiasShare, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const OVER = 'configurable_baseline_model:biased_over';
const UNDER = 'configurable_baseline_model:biased_under';
const score = (model: string) => formatChapScore('mape', chapScore(backtests, model, 'mape'));
/** How much too high (or too low) a biased configuration forecasts, from its `log_bias` option in Chap. */
const bias = (model: string) => `${Math.abs(Math.round(logBiasShare(Number(backtestOfModel(backtests, model).options.log_bias)) * 100))}%`;

export const presentation = metricGuide({
    slug: 'mape',
    metric: 'mape',
    title: 'MAPE: percent off',
    lede: 'Mean absolute percentage error: the miss as a share of what really happened, and why it breaks in quiet weeks.',
    idea: {
        title: 'The miss as a share of what happened',
        lede: 'For each week, divide the cases off by the cases that happened, as a percentage. Then take the average.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="One week">
                        <p>The middle line said <strong>120</strong>, and <strong>160</strong> happened.</p>
                        <p>40 off out of 160 = <strong>25%</strong>.</p>
                    </Card>
                    <Card title="Why a percentage helps">
                        <p>30 cases off is a lot in a district with 50 cases a week, and very little in one with 2 000.</p>
                        <p>A percentage lets you compare districts of different size.</p>
                    </Card>
                </Cards>
                <Note>A week with <strong>0 cases</strong> cannot be divided by. Chap leaves such weeks out of MAPE.</Note>
            </>
        ),
    },
    backtests,
    tryIt: {
        lede: 'Drag the real value towards zero and watch the percentage climb. At zero, the week is left out.',
    },
    backtest: {
        lede: 'Lower is better. In MAPE a quiet week counts as much as the peak week.',
        note: (
            <>
                Forecasting too high is costly. {OVER} forecasts about {bias(OVER)} too high and scores {score(OVER)}, the worst of
                all. {UNDER}, about {bias(UNDER)} too low, scores {score(UNDER)}.
            </>
        ),
    },
    trap: {
        title: 'Quiet weeks blow it up',
        lede: 'The same 20 cases off is a small share of a busy week and a huge share of a quiet one.',
        body: (
            <>
                <Cards>
                    <Card title="Busy week">
                        <p>400 happened, the forecast said 380.</p>
                        <p><strong>5%</strong></p>
                    </Card>
                    <Card title="Quiet week">
                        <p>25 happened, the forecast said 45.</p>
                        <p><strong>80%</strong></p>
                    </Card>
                    <Card title="Zero week">
                        <p>0 happened, the forecast said 20.</p>
                        <p><strong>Left out.</strong> The miss is not counted at all.</p>
                    </Card>
                </Cards>
                <Note>
                    MAPE is also lopsided: a forecast that is too low can be at most 100% off, but one that is too high has no limit. In
                    districts with many quiet or zero weeks, prefer MAE or CRPS.
                </Note>
            </>
        ),
    },
    quiz: {
        question: 'In a district with many weeks of zero cases, what happens to MAPE?',
        options: [
            { label: 'Those weeks are left out, so MAPE only uses the weeks with cases.', correct: true, explanation: 'Yes. Chap cannot divide by zero, so those weeks are skipped, even if the forecast was far off in them.' },
            { label: 'Those weeks count as 0%, so MAPE looks better.', explanation: 'No. They are not counted as 0%: they are not counted at all.' },
            { label: 'Those weeks count as 100%.', explanation: 'No. Chap leaves them out rather than giving them a value.' },
        ],
    },
    takeaways: [
        <>MAPE is the miss as a <strong>percentage of what happened</strong>, so districts of different size can be compared.</>,
        <>Quiet weeks make it <strong>jump</strong>, and weeks with <strong>0 cases are left out</strong>.</>,
        <>Too high can be punished without limit, too low at most 100%.</>,
        <>It reads only the middle line, like MAE and RMSE.</>,
    ],
});
