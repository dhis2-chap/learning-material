import { Card, Cards, Note } from '@learning-material/deck';
import { ChapBandWidths, ScaleComparison, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const POINT = 'configurable_baseline_model:point';
const score = (model: string) => formatChapScore('winkler_score_25_75_log1p', chapScore(backtests, model, 'winkler_score_25_75_log1p'));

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
    backtests,
    tryIt: {
        lede: 'Drag the real value outside the dark band and watch the penalty (red) grow. Then make the band narrower or wider.',
    },
    backtest: {
        lede: 'Lower is better.',
        note: (
            <>
                {ARIMA} has the lowest score, {score(ARIMA)}. The point configuration scores worst, {score(POINT)}: with no band, it
                pays the penalty for almost every real value.
            </>
        ),
    },
    trap: {
        title: 'A balance, not a target',
        lede: 'Too narrow and the penalties pile up; too wide and the width itself costs. Of four bands around the same middle line, the normal one scores best.',
        body: (
            <>
                <ChapBandWidths backtests={backtests} metrics={['winkler_score_25_75_log1p', 'coverage_10_90']} />
                <ScaleComparison metric="winkler_score_25_75_log1p" />
            </>
        ),
    },
    quiz: {
        question: 'Model A has a narrow middle band that often misses. Model B has a wide one that never misses. Which has the better Winkler score?',
        options: [
            { label: 'Always B: it never misses.', explanation: 'Not always. B pays its full width every week. If A’s misses are small, A can still score better.' },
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
