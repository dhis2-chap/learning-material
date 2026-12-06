import type { ReactNode } from 'react';
import { Card, Cards, i18n, N_, Note, rich } from '@learning-material/deck';
import { MissesPlayground, chapScore, formatChapScore, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const ARIMA = 'mstl_arima:laos_weekly';
const MULTISTEP = 'mstl_multistep_model:lao_weekly_ocs';
const score = (model: string, id: Parameters<typeof chapScore>[2]) => formatChapScore(id, chapScore(backtests, model, id));
/** RMSE ÷ MAE for every backtest, lowest and highest. */
const ratios = backtests.map(item => (item.metrics.rmse ?? Number.NaN) / (item.metrics.mae ?? Number.NaN)).filter(Number.isFinite);
const [lowRatio, highRatio] = [Math.min(...ratios), Math.max(...ratios)].map(value => value.toFixed(1));

/** Text made when the slide is shown, so it is in the reader's language, not made once when the module loads. */
const Shown = ({ text }: { text: () => ReactNode }) => <>{text()}</>;

const IdeaBody = () => (
    <>
        <Cards columns={2}>
            <Card title={i18n.t('Four weeks off by 10, 10, 10 and 50')}>
                <p>{rich(i18n.t('<strong>MAE:</strong> (10 + 10 + 10 + 50) ÷ 4 = <strong>20 cases</strong>'))}</p>
                <p>{rich(i18n.t('<strong>RMSE:</strong> √((100 + 100 + 100 + 2 500) ÷ 4) ≈ <strong>26 cases</strong>'))}</p>
            </Card>
            <Card title={i18n.t('Why squaring matters')}>
                <p>{rich(i18n.t('A miss of 50 is five times a miss of 10, but its square is <strong>25 times</strong> as big.'))}</p>
                <p>{i18n.t('So RMSE grows fast when one week is far off, such as a missed outbreak peak.')}</p>
            </Card>
        </Cards>
        <Note>{rich(i18n.t('Like MAE, Chap computes RMSE from the <strong>middle line</strong> (the median) of the forecast.'))}</Note>
    </>
);

const BacktestNote = () => (
    <>
        {i18n.t(
            'Here RMSE is {{low}} to {{high}} times MAE for every configured model: a few forecasts, in some org units and weeks, were missed by much more than the rest. {{model}}: MAE {{mae}}, RMSE {{rmse}}.',
            { low: lowRatio, high: highRatio, model: ARIMA, mae: score(ARIMA, 'mae'), rmse: score(ARIMA, 'rmse') },
        )}
    </>
);

const TrapBody = () => (
    <>
        <Cards columns={2}>
            <Card title={'MAE'}>
                <p>{ARIMA} <strong>{score(ARIMA, 'mae')}</strong> · {MULTISTEP} <strong>{score(MULTISTEP, 'mae')}</strong></p>
                <p>{i18n.t('{{model}}’s middle line is a little closer on average.', { model: ARIMA })}</p>
            </Card>
            <Card title={'RMSE'}>
                <p>{ARIMA} <strong>{score(ARIMA, 'rmse')}</strong> · {MULTISTEP} <strong>{score(MULTISTEP, 'rmse')}</strong></p>
                <p>{i18n.t('But {{model}}’s biggest misses weigh a little less.', { model: MULTISTEP })}</p>
            </Card>
        </Cards>
        <Note>
            {i18n.t(
                'Which matters more depends on the decision. For early warning, one missed outbreak is often worse than many small misses, and RMSE says so. For planning routine stock, MAE is the easier number to read.',
            )}
        </Note>
    </>
);

export const presentation = metricGuide({
    slug: 'rmse',
    metric: 'rmse',
    title: N_('RMSE: when big misses matter more'),
    lede: N_('Root mean squared error squares each miss before averaging, so one missed outbreak weighs more than many small misses.'),
    idea: {
        title: N_('Square the misses first'),
        lede: N_('Square each miss, take the average, then the square root. The result is back in cases, but big misses count much more.'),
        body: <IdeaBody />,
    },
    backtests,
    tryIt: {
        lede: N_('Five ordinary weeks and one you control. Make the last miss bigger and compare the two numbers.'),
        view: <MissesPlayground unit="week" />,
    },
    backtest: {
        lede: N_('Lower is better. RMSE is never below MAE; the bigger the gap, the more uneven the misses.'),
        note: <BacktestNote />,
    },
    trap: {
        title: N_('RMSE and MAE can tell different stories'),
        lede: N_('The two best models in this backtest are close. MAE puts one first, RMSE the other.'),
        body: <TrapBody />,
    },
    quiz: {
        question: N_('A model’s RMSE is much bigger than its MAE. What does that tell you?'),
        options: [
            {
                label: N_('A few forecasts were missed by much more than the rest.'),
                correct: true,
                explanation: N_('Yes. Squaring makes the largest misses dominate, so a big gap means the misses were uneven.'),
            },
            {
                label: N_('The model always forecasts too high.'),
                explanation: N_('No. RMSE, like MAE, treats too high and too low the same. It says nothing about the direction.'),
            },
            { label: N_('The model’s band is too narrow.'), explanation: N_('No. RMSE reads only the middle line, not the band. Look at coverage for that.') },
        ],
    },
    takeaways: [
        <Shown text={() => rich(i18n.t('RMSE is in cases, like MAE, but <strong>big misses count much more</strong>.'))} />,
        <Shown text={() => rich(i18n.t('It is never below MAE. A <strong>large gap</strong> between them means a few forecasts were far off.'))} />,
        <Shown text={() => rich(i18n.t('RMSE and MAE can <strong>rank models differently</strong>. Decide which kind of error matters for the decision.'))} />,
        <Shown text={() => i18n.t('It reads only the middle line. Chap uses the median for it.')} />,
    ],
});
