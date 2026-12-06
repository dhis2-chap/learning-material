import type { ReactNode } from 'react';
import { Card, Cards, i18n, N_, Note, rich } from '@learning-material/deck';
import { backtestOfModel, chapScore, formatChapScore, logBiasShare, metricGuide } from '@learning-material/teaching';
import { chap } from './chap-data';

const backtests = chap.data.backtestScores;
const OVER = 'configurable_baseline_model:biased_over';
const UNDER = 'configurable_baseline_model:biased_under';
const score = (model: string) => formatChapScore('mape', chapScore(backtests, model, 'mape'));
/** How much too high (or too low) a biased configuration forecasts, from its `log_bias` option in Chap. */
const bias = (model: string) => `${Math.abs(Math.round(logBiasShare(Number(backtestOfModel(backtests, model).options.log_bias)) * 100))}%`;

/** Text made when the slide is shown, so it is in the reader's language, not made once when the module loads. */
const Shown = ({ text }: { text: () => ReactNode }) => <>{text()}</>;

const IdeaBody = () => (
    <>
        <Cards columns={2}>
            <Card title={i18n.t('One week')}>
                <p>{rich(i18n.t('The middle line said <strong>120</strong>, and <strong>160</strong> happened.'))}</p>
                <p>{rich(i18n.t('40 off out of 160 = <strong>25%</strong>.'))}</p>
            </Card>
            <Card title={i18n.t('Why a percentage helps')}>
                <p>{i18n.t('30 cases off is a lot in a district with 50 cases a week, and very little in one with 2 000.')}</p>
                <p>{i18n.t('A percentage lets you compare districts of different size.')}</p>
            </Card>
        </Cards>
        <Note>{rich(i18n.t('A week with <strong>0 cases</strong> cannot be divided by. Chap leaves such weeks out of MAPE.'))}</Note>
    </>
);

const BacktestNote = () => (
    <>
        {i18n.t(
            'Forecasting too high is costly. {{over}} forecasts about {{overBias}} too high and scores {{overScore}}, the worst of all. {{under}}, about {{underBias}} too low, scores {{underScore}}.',
            { over: OVER, overBias: bias(OVER), overScore: score(OVER), under: UNDER, underBias: bias(UNDER), underScore: score(UNDER) },
        )}
    </>
);

const TrapBody = () => (
    <>
        <Cards>
            <Card title={i18n.t('Busy week')}>
                <p>{i18n.t('400 happened, the forecast said 380.')}</p>
                <p><strong>{'5%'}</strong></p>
            </Card>
            <Card title={i18n.t('Quiet week')}>
                <p>{i18n.t('25 happened, the forecast said 45.')}</p>
                <p><strong>{'80%'}</strong></p>
            </Card>
            <Card title={i18n.t('Zero week')}>
                <p>{i18n.t('0 happened, the forecast said 20.')}</p>
                <p>{rich(i18n.t('<strong>Left out.</strong> The miss is not counted at all.'))}</p>
            </Card>
        </Cards>
        <Note>
            {i18n.t(
                'MAPE is also lopsided: a forecast that is too low can be at most 100% off, but one that is too high has no limit. In districts with many quiet or zero weeks, prefer MAE or CRPS.',
            )}
        </Note>
    </>
);

export const presentation = metricGuide({
    slug: 'mape',
    metric: 'mape',
    title: N_('MAPE: percent off'),
    lede: N_('Mean absolute percentage error: the miss as a share of what really happened, and why it breaks in quiet weeks.'),
    idea: {
        title: N_('The miss as a share of what happened'),
        lede: N_('For each week, divide the cases off by the cases that happened, as a percentage. Then take the average.'),
        body: <IdeaBody />,
    },
    backtests,
    tryIt: {
        lede: N_('Drag the real value towards zero and watch the percentage climb. At zero, the week is left out.'),
    },
    backtest: {
        lede: N_('Lower is better. In MAPE a quiet week counts as much as the peak week.'),
        note: <BacktestNote />,
    },
    trap: {
        title: N_('Quiet weeks blow it up'),
        lede: N_('The same 20 cases off is a small share of a busy week and a huge share of a quiet one.'),
        body: <TrapBody />,
    },
    quiz: {
        question: N_('In a district with many weeks of zero cases, what happens to MAPE?'),
        options: [
            {
                label: N_('Those weeks are left out, so MAPE only uses the weeks with cases.'),
                correct: true,
                explanation: N_('Yes. Chap cannot divide by zero, so those weeks are skipped, even if the forecast was far off in them.'),
            },
            { label: N_('Those weeks count as 0%, so MAPE looks better.'), explanation: N_('No. They are not counted as 0%: they are not counted at all.') },
            { label: N_('Those weeks count as 100%.'), explanation: N_('No. Chap leaves them out rather than giving them a value.') },
        ],
    },
    takeaways: [
        <Shown text={() => rich(i18n.t('MAPE is the miss as a <strong>percentage of what happened</strong>, so districts of different size can be compared.'))} />,
        <Shown text={() => rich(i18n.t('Quiet weeks make it <strong>jump</strong>, and weeks with <strong>0 cases are left out</strong>.'))} />,
        <Shown text={() => i18n.t('Too high can be punished without limit, too low at most 100%.')} />,
        <Shown text={() => i18n.t('It reads only the middle line, like MAE and RMSE.')} />,
    ],
});
