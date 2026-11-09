import { Card, Cards, Note } from '@learning-material/deck';
import { ScaleComparison, metricGuide } from '@learning-material/teaching';

export const presentation = metricGuide({
    slug: 'crps',
    metric: 'crps_log1p',
    title: 'CRPS: scoring the whole forecast',
    lede: 'CRPS (log1p) scores the middle line and the band together, on a scale where every district counts the same.',
    idea: {
        title: 'One score for the whole forecast',
        lede: 'CRPS compares the whole forecast, every level from the bottom of the band to the top, with what happened. It rewards putting the weight close to the real value.',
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
                    A forecast with no band at all scores its plain miss: for one month, CRPS is then the same as MAE. Chap computes CRPS on{' '}
                    <strong>log(1 + cases)</strong>, from 100 forecast samples. These slides use the five quantiles drawn on the chart, so
                    the numbers are close to Chap’s, not identical.
                </Note>
            </>
        ),
    },
    tryIt: {
        lede: 'The score is lowest near the middle line. Change the band width: near the middle a narrow band wins; far away a wide one does.',
        notes: 'Set the real value to 120 and narrow the band: the score drops. Move the real value to 250 and narrow the band: the score rises. CRPS rewards being sharp only when you are right.',
    },
    backtest: {
        lede: 'Lower is better. Chap lists CRPS (log1p) first among the headline metrics, so it decides the ranking first.',
        note: (
            <>
                Seasonal shift persistence scores best in both years. In the normal year MAE preferred seasonal median by one case, but
                CRPS also sees the band: persistence’s band caught more of the real values.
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
                    That is why scores can be averaged fairly over many districts. But “CRPS 0.14” is not 14 cases or 14%: compare it with
                    the baseline’s CRPS on the same data.
                </Note>
            </>
        ),
    },
    quiz: {
        question: 'Your model has CRPS (log1p) 0.12. The baseline has 0.15 on the same backtest. What can you say?',
        options: [
            { label: 'The model is off by 12 cases on average.', explanation: 'No. CRPS (log1p) has no unit: it is not cases.' },
            { label: 'The model scores 20% better than the baseline.', correct: true, explanation: 'Yes: 1 − 0.12 ÷ 0.15 = 0.2. That is how Chap compares a model with a baseline.' },
            { label: 'The model is better in every district and month.', explanation: 'No. It is an average. The model can still lose in some districts or months: look at those too.' },
        ],
    },
    takeaways: [
        <>CRPS scores the <strong>whole forecast</strong>: middle line and band together.</>,
        <>It rewards a forecast that is <strong>close and sharp</strong>, and punishes one that is sure and wrong.</>,
        <>Chap computes it on <strong>log(1 + cases)</strong>: no unit, and districts of any size count alike.</>,
        <>Read it <strong>against the baseline</strong>: “20% better than the baseline”.</>,
    ],
});
