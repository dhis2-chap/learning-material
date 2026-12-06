import type { ReactNode } from 'react';
import { Card, Cards, i18n, N_, Note, rich } from '@learning-material/deck';
import { ScaleComparison, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const BASELINE = 'configurable_baseline_model:baseline';
const POINT = 'configurable_baseline_model:point';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));
const better = Math.round((1 - chapScore(backtests, ARIMA, 'crps_log1p') / chapScore(backtests, BASELINE, 'crps_log1p')) * 100);
const casesOff = Math.round(chapScore(backtests, ARIMA, 'crps_log1p') * 100);

/** Text made when the slide is shown, so it is in the reader's language, not made once when the module loads. */
const Shown = ({ text }: { text: () => ReactNode }) => <>{text()}</>;

const IdeaBody = () => (
    <>
        <Cards>
            <Card title={i18n.t('Close and sharp')}>
                <p>{rich(i18n.t('The middle line is near the real value and the band is narrow. <strong>Low score</strong>: best.'))}</p>
            </Card>
            <Card title={i18n.t('Close but vague')}>
                <p>{rich(i18n.t('Near the real value, but the band is wide: it hedged. <strong>Medium score.</strong>'))}</p>
            </Card>
            <Card title={i18n.t('Far off and sure')}>
                <p>{rich(i18n.t('A narrow band in the wrong place. <strong>High score</strong>: worst.'))}</p>
            </Card>
        </Cards>
        <Note>
            {rich(i18n.t(
                'A forecast with one single value scores its plain miss: CRPS is then the same as MAE. Chap computes CRPS on <strong>log(1 + cases)</strong>, from the model’s forecast samples. The next slide uses the five quantiles drawn on the chart, so its numbers are close to Chap’s, not identical.',
            ))}
        </Note>
    </>
);

const BacktestNote = () => (
    <>
        {i18n.t(
            '{{best}} scores best ({{bestScore}}), just ahead of {{next}} ({{nextScore}}). The point configuration has no band, so its CRPS on cases is its MAE: {{crps}} and {{mae}}.',
            {
                best: ARIMA,
                bestScore: score(ARIMA, 'crps_log1p'),
                next: MULTISTEP,
                nextScore: score(MULTISTEP, 'crps_log1p'),
                crps: score(POINT, 'crps'),
                mae: score(POINT, 'mae'),
            },
        )}
    </>
);

const TrapBody = () => (
    <>
        <ScaleComparison metric="crps_log1p" />
        <Note>
            {i18n.t(
                'That is why scores can be averaged fairly over many districts. But “CRPS {{score}}” is not {{cases}} cases or a percentage: compare it with the baseline’s CRPS on the same data.',
                { score: score(ARIMA, 'crps_log1p'), cases: casesOff },
            )}
        </Note>
    </>
);

export const presentation = metricGuide({
    slug: 'crps',
    metric: 'crps_log1p',
    title: N_('CRPS: scoring the whole forecast'),
    lede: N_('CRPS (log1p) scores all the predicted values of a forecast, not only the middle line, on a scale where every district counts the same.'),
    idea: {
        title: N_('One score for the whole forecast'),
        lede: N_('CRPS compares the whole forecast, every predicted value (sample), with what happened. The band is a picture of those values. It rewards putting the weight close to the real value.'),
        body: <IdeaBody />,
    },
    backtests,
    tryIt: {
        lede: N_('The score is lowest near the middle line. Change the band width: near the middle a narrow band wins; far away a wide one does.'),
    },
    backtest: {
        lede: N_('Lower is better. Chap lists CRPS (log1p) first among the headline metrics, so it decides the ranking first.'),
        note: <BacktestNote />,
    },
    trap: {
        title: N_('A score without a unit'),
        lede: N_('On log(1 + cases), a forecast 50% too low scores about the same in a small and a large district. In cases, the large one would count ten times as much.'),
        body: <TrapBody />,
    },
    // A getter, so the question is made in the reader's language when the slide shows it.
    get quiz() {
        return {
            question: i18n.t(
                'One model scores CRPS (log1p) {{model}}. The baseline, seasonal shift persistence, scores {{baseline}} on the same data. Which is true?',
                { model: score(ARIMA, 'crps_log1p'), baseline: score(BASELINE, 'crps_log1p') },
            ),
            options: [
                {
                    label: i18n.t('The model is better than the baseline.'),
                    correct: true,
                    explanation: i18n.t('Yes. Lower is better, so {{model}} beats {{baseline}}: about {{better}}% better.', {
                        model: score(ARIMA, 'crps_log1p'),
                        baseline: score(BASELINE, 'crps_log1p'),
                        better,
                    }),
                },
                { label: i18n.t('The baseline is better: its score is higher.'), explanation: i18n.t('No. For CRPS, lower is better.') },
                {
                    label: i18n.t('The model is {{cases}} cases off.', { cases: casesOff }),
                    explanation: i18n.t('No. CRPS (log1p) has no unit: it is not cases. Compare it with the baseline’s score instead.'),
                },
            ],
        };
    },
    takeaways: [
        <Shown text={() => rich(i18n.t('CRPS scores the <strong>whole forecast</strong>: all the predicted values, not only the middle line.'))} />,
        <Shown text={() => rich(i18n.t('It rewards a forecast that is <strong>close and sharp</strong>, and punishes one that is sure and wrong.'))} />,
        <Shown text={() => rich(i18n.t('Chap computes it on <strong>log(1 + cases)</strong>: no unit, and districts of any size count alike.'))} />,
        <Shown text={() => rich(i18n.t('Read it <strong>against the baseline</strong>: “{{better}}% better than the baseline”.', { better }))} />,
    ],
});
