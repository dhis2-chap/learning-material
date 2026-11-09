import { Card, Cards, Note } from '@learning-material/deck';
import { MissesPlayground, metricGuide } from '@learning-material/teaching';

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
                    <Card title="Four months off by 10, 10, 10 and 50">
                        <p><strong>MAE:</strong> (10 + 10 + 10 + 50) ÷ 4 = <strong>20 cases</strong></p>
                        <p><strong>RMSE:</strong> √((100 + 100 + 100 + 2 500) ÷ 4) ≈ <strong>26 cases</strong></p>
                    </Card>
                    <Card title="Why squaring matters">
                        <p>A miss of 50 is five times a miss of 10, but its square is <strong>25 times</strong> as big.</p>
                        <p>So RMSE grows fast when one month is far off, such as a missed outbreak peak.</p>
                    </Card>
                </Cards>
                <Note>Like MAE, Chap computes RMSE from the <strong>middle line</strong> (the median) of the forecast.</Note>
            </>
        ),
    },
    tryIt: {
        lede: 'Five ordinary months and one you control. Make the last miss bigger and compare the two numbers.',
        view: <MissesPlayground />,
        notes: 'With the last miss at about 15, the two numbers are close (13 and 13). Push it to 200: MAE grows about three and a half times, RMSE about six times.',
    },
    backtest: {
        lede: 'Lower is better. RMSE is never below MAE; the bigger the gap, the more uneven the misses.',
        note: (
            <>
                Global median, a flat line, misses the outbreak peak badly: in 2024 its RMSE is 88 cases against an MAE of 52.
                Seasonal shift persistence keeps the two close, 19 and 15: its misses are even.
            </>
        ),
    },
    trap: {
        title: 'RMSE and MAE can disagree',
        lede: 'In the normal year, MAE puts global median ahead of the naive model. RMSE puts the naive model ahead.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="MAE, 2025">
                        <p>Global median <strong>30</strong> · naive model <strong>33</strong> cases</p>
                        <p>Global median is closer in most months.</p>
                    </Card>
                    <Card title="RMSE, 2025">
                        <p>Global median <strong>49</strong> · naive model <strong>41</strong> cases</p>
                        <p>But when global median misses, it misses by more.</p>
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
            { label: 'A few months were missed by much more than the rest.', correct: true, explanation: 'Yes. Squaring makes the largest misses dominate, so a big gap means the misses were uneven.' },
            { label: 'The model always forecasts too high.', explanation: 'No. RMSE, like MAE, treats too high and too low the same. It says nothing about the direction.' },
            { label: 'The model’s band is too narrow.', explanation: 'No. RMSE reads only the middle line, not the band. Look at coverage for that.' },
        ],
    },
    takeaways: [
        <>RMSE is in cases, like MAE, but <strong>big misses count much more</strong>.</>,
        <>It is never below MAE. A <strong>large gap</strong> between them means a few months were far off.</>,
        <>RMSE and MAE can <strong>rank models differently</strong>. Decide which kind of error matters for the decision.</>,
        <>It reads only the middle line. Chap uses the median for it.</>,
    ],
});
