import './coverage.css';
import './baselineReminder.css';
import { Heading, Points, type Slide } from '@learning-material/deck';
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
        { label: 'Seasonal shift persistence (baseline model)', crps: baseline.crps },
    ];
    return (
        <div className={hidden ? 'baseline-against reveal-hidden' : 'baseline-against'} aria-hidden={hidden || undefined}>
            <h3>CRPS on the same backtest: lower is better</h3>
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
            <p className="baseline-better"><strong>{Math.round(better * 100)}% better</strong> than the baseline model.</p>
            <p className="muted">Two backtests on Chap, {model.splits} splits each. The case numbers are simulated.</p>
        </div>
    );
};

const ITEMS = [
    <><strong>A baseline model</strong> is a simple rule that uses only past cases: no rainfall, no temperature. A person could follow it with pen and paper.</>,
    <><strong>A score alone says little.</strong> “CRPS 6.9”: is that good? It depends on how hard the place is to forecast.</>,
    <><strong>So compare with a baseline model</strong> on the same data. Always say which one.</>,
    <><strong>A model should beat the baseline.</strong> If it does not, it is not worth its extra data and effort.</>,
];

export const baselineReminder: Slide = {
    title: 'Baseline models: a reminder',
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title="Baseline models: a reminder" />
            <div className="baseline-layout">
                <Points step={step} items={ITEMS} />
                <Against hidden={step < 2} />
            </div>
        </>
    ),
};
