import { Card, Cards, Note } from '@learning-material/deck';
import { metricGuide } from '@learning-material/teaching';

export const presentation = metricGuide({
    slug: 'mape',
    metric: 'mape',
    title: 'MAPE: percent off',
    lede: 'Mean absolute percentage error: the miss as a share of what really happened, and why it breaks in quiet months.',
    idea: {
        title: 'The miss as a share of what happened',
        lede: 'For each month, divide the cases off by the cases that happened, as a percentage. Then take the average.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="One month">
                        <p>The middle line said <strong>120</strong>, and <strong>160</strong> happened.</p>
                        <p>40 off out of 160 = <strong>25%</strong>.</p>
                    </Card>
                    <Card title="Why a percentage helps">
                        <p>30 cases off is a lot in a district with 50 cases a month, and very little in one with 2 000.</p>
                        <p>A percentage lets you compare districts of different size.</p>
                    </Card>
                </Cards>
                <Note>A month with <strong>0 cases</strong> cannot be divided by. Chap leaves such months out of MAPE.</Note>
            </>
        ),
    },
    tryIt: {
        lede: 'Drag the real value towards zero and watch the percentage climb. At zero, the month is left out.',
        notes: 'The same 20 cases off is 10% at 200 cases and 100% at 20 cases. The curve shoots up near zero.',
    },
    backtest: {
        lede: 'Lower is better. In MAPE a quiet month counts as much as the peak month.',
        note: (
            <>
                In the normal year, seasonal median has the lowest MAE but seasonal shift persistence has the lowest MAPE (12% against
                13%). The two metrics weigh months differently: a few cases off in a quiet month is a large percentage.
            </>
        ),
    },
    trap: {
        title: 'Quiet months blow it up',
        lede: 'The same 20 cases off is a small share of a busy month and a huge share of a quiet one.',
        body: (
            <>
                <Cards>
                    <Card title="Busy month">
                        <p>400 happened, the forecast said 380.</p>
                        <p><strong>5%</strong></p>
                    </Card>
                    <Card title="Quiet month">
                        <p>25 happened, the forecast said 45.</p>
                        <p><strong>80%</strong></p>
                    </Card>
                    <Card title="Zero month">
                        <p>0 happened, the forecast said 20.</p>
                        <p><strong>Left out.</strong> The miss is not counted at all.</p>
                    </Card>
                </Cards>
                <Note>
                    MAPE is also lopsided: a forecast that is too low can be at most 100% off, but one that is too high has no limit. In
                    districts with many quiet or zero months, prefer MAE or CRPS.
                </Note>
            </>
        ),
    },
    quiz: {
        question: 'In a district with many months of zero cases, what happens to MAPE?',
        options: [
            { label: 'Those months are left out, so MAPE only uses the months with cases.', correct: true, explanation: 'Yes. Chap cannot divide by zero, so those months are skipped, even if the forecast was far off in them.' },
            { label: 'Those months count as 0%, so MAPE looks better.', explanation: 'No. They are not counted as 0%: they are not counted at all.' },
            { label: 'Those months count as 100%.', explanation: 'No. Chap leaves them out rather than giving them a value.' },
        ],
    },
    takeaways: [
        <>MAPE is the miss as a <strong>percentage of what happened</strong>, so districts of different size can be compared.</>,
        <>Quiet months make it <strong>jump</strong>, and months with <strong>0 cases are left out</strong>.</>,
        <>Too high can be punished without limit, too low at most 100%.</>,
        <>It reads only the middle line, like MAE and RMSE.</>,
    ],
});
