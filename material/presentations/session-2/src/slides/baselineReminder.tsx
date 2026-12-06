import './coverage.css';
import './baselineReminder.css';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';

// What a baseline model is and why a model should beat it, with one comparison from the backtests saved with this
// presentation: the best model on CRPS against seasonal shift persistence on the same data.

/** `configurable_baseline_model:baseline` gives the same samples as Chap's built-in seasonal shift persistence. */
const BASELINE = 'configurable_baseline_model:baseline';
const PACKAGE = 'configurable_baseline_model';

const comparison = () => {
    const baseline = chap.data.models.find(item => item.model === BASELINE);
    const model = chap.data.models.filter(item => !item.model.startsWith(`${PACKAGE}:`)).sort((a, b) => a.crps - b.crps)[0];
    return baseline && model ? { baseline, model, better: 1 - model.crps / baseline.crps } : undefined;
};

const Against = ({ hidden }: { hidden: boolean }) => {
    const found = comparison();
    if (!found) return null;
    const { baseline, model, better } = found;
    const rows = [
        { label: <code>{model.model}</code>, crps: model.crps },
        { label: i18n.t('Seasonal shift persistence (baseline model)'), crps: baseline.crps },
    ];
    return (
        <div className={hidden ? 'baseline-against reveal-hidden' : 'baseline-against'} aria-hidden={hidden || undefined}>
            <h3>{i18n.t('CRPS on the same backtest: lower is better')}</h3>
            <div className="coverage-rows">
                {rows.map((row, index) => (
                    <div key={index} style={{ display: 'contents' }}>
                        <span className="coverage-model">{row.label}</span>
                        <div className="coverage-track">
                            <div className={index === 0 ? 'coverage-bar' : 'coverage-bar baseline-bar'} style={{ width: `${(100 * row.crps) / baseline.crps}%` }} />
                        </div>
                        <span className="coverage-value">{row.crps.toFixed(1)}</span>
                    </div>
                ))}
            </div>
            <p className="baseline-better">{rich(i18n.t('<strong>{{percent}}% better</strong> than the baseline model.', { percent: Math.round(better * 100) }))}</p>
            <p className="muted">{i18n.t('Two backtests on Chap, {{splits}} splits each. The case numbers are simulated.', { splits: model.splits })}</p>
        </div>
    );
};

const ITEMS = [
    N_('<strong>A baseline model</strong> is a model that follows a simple rule. It uses only past cases, no covariates such as rainfall or temperature.'),
    N_('<strong>A score alone says little.</strong> “CRPS 6.9”: is that good? It depends on how hard the place is to forecast.'),
    N_('<strong>So compare with a baseline model</strong> on the same data. Always say which one.'),
    N_('<strong>A model should beat the baseline.</strong> If it does not, it is not worth its extra data and effort.'),
];

export const baselineReminder: Slide = {
    title: N_('Baseline models: a reminder'),
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Baseline models: a reminder')} />
            <div className="baseline-layout">
                <Points step={step} items={ITEMS.map(item => rich(i18n.t(item)))} />
                <Against hidden={step < 2} />
            </div>
        </>
    ),
};
