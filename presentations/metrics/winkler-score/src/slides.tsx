import { Card, Cards, Note } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BandStretch, ScaleComparison, metricGuide } from '@learning-material/teaching';

export const presentation = metricGuide({
    slug: 'winkler-score',
    metric: 'winkler_score_25_75_log1p',
    title: 'Winkler score: tight and right',
    lede: 'Winkler 25-75 (log1p) rewards a narrow middle band and penalises every real value that lands outside it.',
    idea: {
        title: 'Band width, plus a penalty for misses',
        lede: 'Take the dark middle band (25–75%). The score is its width. If the real value lands outside, add 4 times the distance to the band.',
        body: (
            <>
                <Cards columns={2}>
                    <Card title="In cases">
                        <p>Middle band 100 to 145: width <strong>45</strong>.</p>
                        <p>160 happened: 15 above the band, so add 4 × 15 = <strong>60</strong>.</p>
                        <p>Score: 45 + 60 = <strong>105</strong>.</p>
                    </Card>
                    <Card title="Why 4 times?">
                        <p>The middle band should hold half of the real values. The penalty, 2 ÷ 0.5 = 4, makes a band that is too narrow
                            cost more than it saves.</p>
                    </Card>
                </Cards>
                <Note>
                    Chap does this on <strong>log(1 + cases)</strong> instead of cases (that is the “log1p”), so the score is about relative
                    misses and has no unit. The next slides show both.
                </Note>
            </>
        ),
    },
    tryIt: {
        lede: 'Drag the real value outside the dark band and watch the penalty (red) grow. Then make the band narrower or wider.',
        notes: 'Inside the band the curve is flat: the score is just the width. Outside it rises four times as steeply as the miss.',
    },
    backtest: {
        lede: 'Lower is better.',
        note: (
            <>
                Seasonal shift persistence has the lowest score in both years: its middle band is narrow, and the real values stay close
                to it. The flat baselines pay for wide bands and big misses at the peak.
            </>
        ),
    },
    trap: {
        title: 'A balance, not a target',
        lede: 'Too narrow and the penalties pile up; too wide and the width itself costs. Pick a baseline and find the width with the lowest score.',
        body: (
            <>
                <BandStretch data={SYNTHETIC_DISTRICT} metrics={['winkler_score_25_75_log1p', 'coverage_10_90']} />
                <ScaleComparison metric="winkler_score_25_75_log1p" />
            </>
        ),
        notes: 'The two cards below show why Chap uses log(1 + cases): the same 50% miss scores about the same in a small and a large district.',
    },
    quiz: {
        question: 'Model A has a narrow middle band that often misses. Model B has a wide one that never misses. Which has the better Winkler score?',
        options: [
            { label: 'Always B: it never misses.', explanation: 'Not always. B pays its full width every month. If A’s misses are small, A can still score better.' },
            { label: 'Always A: it is narrower.', explanation: 'Not always. Each miss costs A four times the distance. Big misses make A worse.' },
            { label: 'It depends on how far A’s misses are.', correct: true, explanation: 'Yes. The score weighs the width against the misses. That balance is the point of it.' },
        ],
    },
    takeaways: [
        <>Winkler 25-75 = <strong>width of the middle band</strong> + <strong>4 × the distance outside</strong> it.</>,
        <>It rewards bands that are <strong>narrow and still right</strong>: tight and right.</>,
        <>Chap scores it on <strong>log(1 + cases)</strong>, so a small and a large district count alike. The number has no unit.</>,
        <>Compare it with the <strong>baseline’s score</strong>, never on its own.</>,
    ],
});
