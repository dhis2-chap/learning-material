import { Note } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BandStretch, metricGuide } from '@learning-material/teaching';

const Example = () => (
    <div className="scoreboard-wrap">
        <table className="scoreboard">
            <thead>
                <tr><th scope="col">Month</th><th scope="col">Middle line said</th><th scope="col">Happened</th><th scope="col">Cases off</th></tr>
            </thead>
            <tbody>
                <tr><th scope="row">March</th><td>120</td><td>160</td><td>40</td></tr>
                <tr><th scope="row">April</th><td>90</td><td>80</td><td>10</td></tr>
                <tr><th scope="row">May</th><td>60</td><td>60</td><td>0</td></tr>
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
        lede: 'For each forecast month, count how many cases the middle line was off. Then take the average.',
        body: (
            <>
                <Example />
                <Note>
                    Chap takes the <strong>middle line</strong> of the forecast (the median) for MAE, RMSE and MAPE. Too high and too low
                    count the same: 40 cases off is 40 cases off.
                </Note>
            </>
        ),
        notes: 'Ask the room: in your district, would being 17 cases off per month be good or bad? It depends on the size of the district, which is why we always compare with a baseline.',
    },
    tryIt: {
        lede: 'The orange dot is what happened. Drag it, then change the band width. Does MAE care about the band?',
        notes: 'The curve below the line is a V: the score grows by one for every case off. Changing the band width does nothing to MAE.',
    },
    backtest: {
        lede: 'Lower is better. Twelve forecast months per year, from Session 1’s backtest.',
        note: (
            <>
                In the normal year the two seasonal baselines are within one case of each other: seasonal median 9, seasonal shift persistence
                10. In the outbreak year seasonal shift persistence is far ahead, because it follows the latest month up.
            </>
        ),
    },
    trap: {
        title: 'MAE does not see the band',
        lede: 'Make every band wider or narrower. MAE stays the same, while coverage moves a lot. Read MAE next to a band metric.',
        body: <BandStretch data={SYNTHETIC_DISTRICT} metrics={['mae', 'coverage_10_90']} />,
        notes: 'Two models with the same MAE can be very different: one with an honest band, one that is far too sure of itself.',
    },
    quiz: {
        question: 'Two models both have an MAE of 12 cases. What do you know?',
        options: [
            { label: 'They are equally good forecasts.', explanation: 'Not quite. MAE only reads the middle line. One of them may have a band that is far too narrow or far too wide.' },
            { label: 'Their middle lines were equally close, on average.', correct: true, explanation: 'Yes. That is all MAE says. To judge the band, look at coverage, Winkler score or CRPS.' },
            { label: 'Both caught about 8 in 10 real values in their band.', explanation: 'That is coverage, a different metric. MAE ignores the band completely.' },
        ],
    },
    takeaways: [
        <>MAE is in <strong>cases</strong>: “on average, the forecast was about 10 cases off per month”.</>,
        <>It reads only the <strong>middle line</strong>. The band does not change it.</>,
        <>Every case off counts the same, so one big miss is not punished extra. RMSE does that.</>,
        <>A number in cases means little alone: compare it with the <strong>baseline’s MAE</strong>.</>,
    ],
});
