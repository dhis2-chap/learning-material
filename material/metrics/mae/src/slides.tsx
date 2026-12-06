import type { ReactNode } from 'react';
import { i18n, N_, Note, rich } from '@learning-material/deck';
import { ChapBandWidths, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const NARROW = 'configurable_baseline_model:narrow';
const WIDE = 'configurable_baseline_model:wide';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));

/** Text made when the slide is shown, so it is in the reader's language, not made once when the module loads. */
const Shown = ({ text }: { text: () => ReactNode }) => <>{text()}</>;

const Example = () => (
    <div className="scoreboard-wrap">
        <table className="scoreboard">
            <thead>
                <tr>
                    <th scope="col">{i18n.t('Week')}</th>
                    <th scope="col">{i18n.t('Middle line said')}</th>
                    <th scope="col">{i18n.t('Happened')}</th>
                    <th scope="col">{i18n.t('Cases off')}</th>
                </tr>
            </thead>
            <tbody>
                <tr><th scope="row">{i18n.t('Week {{week}}', { week: 10 })}</th><td>120</td><td>160</td><td>40</td></tr>
                <tr><th scope="row">{i18n.t('Week {{week}}', { week: 11 })}</th><td>90</td><td>80</td><td>10</td></tr>
                <tr><th scope="row">{i18n.t('Week {{week}}', { week: 12 })}</th><td>60</td><td>60</td><td>0</td></tr>
                <tr><th scope="row">{'MAE'}</th><td colSpan={2} /><td><strong>{i18n.t('(40 + 10 + 0) ÷ 3 ≈ 17 cases')}</strong></td></tr>
            </tbody>
        </table>
    </div>
);

const IdeaBody = () => (
    <>
        <Example />
        <Note>
            {rich(i18n.t(
                'Chap takes the <strong>middle line</strong> of the forecast (the median) for MAE, RMSE and MAPE. Too high and too low count the same: 40 cases off is 40 cases off.',
            ))}
        </Note>
    </>
);

const BacktestNote = () => (
    <>
        {i18n.t(
            '{{first}} ({{firstScore}}) and {{second}} ({{secondScore}}) are close. Four configurations of configurable_baseline_model share one MAE, {{shared}}: they have the same middle line and differ only in the band.',
            {
                first: ARIMA,
                firstScore: score(ARIMA, 'mae'),
                second: MULTISTEP,
                secondScore: score(MULTISTEP, 'mae'),
                shared: score(NARROW, 'mae'),
            },
        )}
    </>
);

export const presentation = metricGuide({
    slug: 'mae',
    metric: 'mae',
    title: N_('MAE: cases off, on average'),
    lede: N_('Mean absolute error: how many cases the middle line was off, on average. The easiest metric to explain.'),
    idea: {
        title: N_('The average miss of the middle line'),
        lede: N_('For each forecast week, count how many cases the middle line was off. Then take the average.'),
        body: <IdeaBody />,
    },
    backtests,
    tryIt: {
        lede: N_('The orange dot is what happened. Drag it, then change the band width. Does MAE care about the band?'),
    },
    backtest: {
        lede: N_('Lower is better. The average over every week and org unit the backtest forecast.'),
        note: <BacktestNote />,
    },
    trap: {
        title: N_('MAE does not see the band'),
        lede: N_('Four configurations of configurable_baseline_model in Chap, from no band to a wide one. MAE stays the same, while coverage moves a lot. Read MAE next to a band metric.'),
        body: <ChapBandWidths backtests={backtests} metrics={['mae', 'coverage_10_90']} />,
    },
    // A getter, so the question is made in the reader's language when the slide shows it.
    get quiz() {
        return {
            question: i18n.t('In Chap, {{narrow}} and {{wide}} both have an MAE of {{mae}}. What do you know?', {
                narrow: NARROW,
                wide: WIDE,
                mae: score(NARROW, 'mae'),
            }),
            options: [
                {
                    label: i18n.t('They are equally good forecasts.'),
                    explanation: i18n.t(
                        'Not quite. MAE only reads the middle line. Their bands differ a lot: coverage {{narrow}} against {{wide}}.',
                        { narrow: score(NARROW, 'coverage_10_90'), wide: score(WIDE, 'coverage_10_90') },
                    ),
                },
                {
                    label: i18n.t('Their middle lines were equally close, on average.'),
                    correct: true,
                    explanation: i18n.t('Yes. That is all MAE says. To judge the band, look at coverage, Winkler score or CRPS.'),
                },
                {
                    label: i18n.t('Both caught about 8 in 10 real values in their band.'),
                    explanation: i18n.t('That is coverage, a different metric. MAE ignores the band completely.'),
                },
            ],
        };
    },
    takeaways: [
        <Shown
            text={() => rich(i18n.t('MAE is in <strong>cases</strong>: “on average, the forecast was about {{cases}} cases off per week”.', {
                cases: Math.round(chapScore(backtests, ARIMA, 'mae')),
            }))}
        />,
        <Shown text={() => rich(i18n.t('It reads only the <strong>middle line</strong>. The band does not change it.'))} />,
        <Shown text={() => i18n.t('Every case off counts the same, so one big miss is not punished extra. RMSE does that.')} />,
        <Shown text={() => rich(i18n.t('A number in cases means little alone: compare it with the <strong>baseline’s MAE</strong>.'))} />,
    ],
});
