import { Card, Cards, Heading, i18n, N_, Note, rich, TitleSlide, type Presentation } from '@learning-material/deck';
import { BacktestGrid } from './BacktestGrid';
import { SPLITS_FOR_SELECTION_BIAS } from './splits';

// The backtest parameters of the Modeling App, as chap-core uses them: chap_core/api_types.py (BacktestParamsBase),
// chap_core/assessment/dataset_splitting.py (where the splits fall), prediction_evaluator.py (training runs),
// assessment/weather_providers/ (future weather) and services/selection_bias_service.py (selection bias).
// Session 5 takes these slides by title before its evaluation task.

const TITLE = N_('Backtest parameters');
const LABEL = N_('Guide');
const PARTS = [N_('What each parameter changes'), N_('Try them')];
/** The rows of the selection bias table, one column for each number of forecast periods. */
const SELECTION_BIAS_ROWS: [string, (periods: number, splits: number) => number][] = [
    [N_('Forecast periods'), periods => periods],
    [N_('Splits needed, at least'), (_, splits) => splits],
];
const SUMMARY = N_('What each backtest parameter in the Modeling App changes, with a timeline to try them on: forecast periods, splits, step, training runs and future weather.');

export const presentation: Presentation = {
    slug: 'backtest-parameters',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('What a backtest does'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('What a backtest does')}
                        lede={i18n.t('Chap pretends it is an earlier month and hides what came after. The model forecasts the hidden months, and Chap compares the forecast with what was reported. Each such row is a split.')} />
                    <BacktestGrid initial={{ nPeriods: 3, nSplits: 1, stride: 1, nRetrain: 1 }} controls={false} />
                    <Note>{i18n.t('A period is a month or a week, as in your data. These pictures use months.')}</Note>
                </>
            ),
        },
        {
            title: N_('Forecast periods'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Forecast periods')}
                        lede={i18n.t('How many months ahead each split forecasts. Choose as far ahead as the decision needs: forecasts further ahead are usually less certain.')} />
                    <BacktestGrid initial={{ nPeriods: 2, nSplits: 3, stride: 3, nRetrain: 1 }} controls={['nPeriods']} />
                </>
            ),
        },
        {
            title: N_('Number of splits'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Number of splits')}
                        lede={i18n.t('How many times Chap pretends it is an earlier month. More splits give more forecasts to score, so one lucky stretch counts for less. They also take longer to run.')} />
                    <BacktestGrid initial={{ nPeriods: 3, nSplits: 2, stride: 3, nRetrain: 1 }} controls={['nSplits']} />
                </>
            ),
        },
        {
            title: N_('Step between splits'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Step between splits')}
                        lede={i18n.t('How many months from one split to the next. With 1, every month is a split and the forecasts overlap. With a step as long as the forecast periods, they follow each other.')} />
                    <BacktestGrid initial={{ nPeriods: 3, nSplits: 4, stride: 1, nRetrain: 1 }} controls={['stride']} />
                </>
            ),
        },
        {
            title: N_('Number of training runs'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Number of training runs')}
                        lede={i18n.t('With 1, the model is trained once, before the first split, and later splits only let it read the newer months. More runs train it again at evenly spaced splits, which takes longer.')} />
                    <BacktestGrid initial={{ nPeriods: 3, nSplits: 6, stride: 2, nRetrain: 1 }} controls={['nRetrain']} />
                </>
            ),
        },
        {
            title: N_('Try the backtest parameters'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Try it')} title={i18n.t('Try the backtest parameters')}
                        lede={i18n.t('Change all four and watch where the splits fall.')} />
                    <BacktestGrid initial={{ nPeriods: 3, nSplits: 4, stride: 3, nRetrain: 1 }} />
                </>
            ),
        },
        {
            title: N_('Enough splits to estimate selection bias'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Enough splits to estimate selection bias')}
                        lede={i18n.t('When you pick the best of several models, part of its lead can be luck. Chap estimates how much, when at least two models were evaluated with the same settings and there are enough splits.')} />
                    <table className="bp-table bp-table-across">
                        <tbody>
                            {SELECTION_BIAS_ROWS.map(([label, value]) => (
                                <tr key={label}>
                                    <th scope="row">{i18n.t(label)}</th>
                                    {SPLITS_FOR_SELECTION_BIAS.map(([periods, splits]) => <td key={periods}>{value(periods, splits)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Note>{rich(i18n.t('The further ahead each split forecasts, the more splits Chap needs. Use a step of 1 and a few more splits than the table says. The estimate shows as <strong>Selection bias</strong> under the evaluation table.'))}</Note>
                </>
            ),
        },
        {
            title: N_('Future-weather provider'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Future-weather provider')}
                        lede={i18n.t('When a model uses climate data, it needs the weather of the weeks it forecasts. In real use nobody knows it yet, so the provider says what the model gets instead.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Seasonal climatology')}>
                            <p>{i18n.t('The usual weather for that week of the year in each place, from the past data. The default.')}</p>
                        </Card>
                        <Card title={i18n.t('Damped persistence')}>
                            <p>{i18n.t('The usual weather plus how far the weather is from usual now, fading as the forecast goes further ahead.')}</p>
                        </Card>
                        <Card title={i18n.t('MSTL + ARIMA')}>
                            <p>{i18n.t('A forecast of the weather from its own past. It needs more than two years of data.')}</p>
                        </Card>
                        <Card title={i18n.t('Observed weather')}>
                            <p>{i18n.t('The weather that really happened. It looks ahead, so the scores look better than they will in real use. Only for checking a model: a prediction setup made from it cannot forecast.')}</p>
                        </Card>
                    </Cards>
                    <Note>{i18n.t('A prediction setup uses the provider its backtest was run with, so pick the one you would use for real forecasts.')}</Note>
                </>
            ),
        },
    ],
};
