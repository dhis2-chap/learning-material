import './teaching.css';
import './evaluation.css';
import './chap-evaluation.css';
import { useMemo } from 'react';
import { ComparisonPlot, getStableMaxYByOrgUnitId } from '@chap-blocks/ui';
import type { CaseSeries } from '@learning-material/data';
import type { BaselineId } from './baselines';
import { toChapEvaluation } from './chapEvaluation';

export { canBacktest, evaluationWindow, toChapEvaluation } from './chapEvaluation';

/** The series ResultPlot draws, in the app's own words, with what each one means. */
const LEGEND = [
    { swatch: 'swatch-observed', name: 'Actual values', text: 'The orange line: the truth. What was really reported, month by month.' },
    { swatch: 'swatch-median', name: 'Median prediction', text: 'The blue line: the model’s middle forecast, made before the month happened.' },
    { swatch: 'swatch-mid', name: '50% prediction interval', text: 'The dark band. The model expects half of the real values inside it.' },
    { swatch: 'swatch-wide', name: '80% prediction interval', text: 'The light band. The model expects about 8 in 10 real values inside it. A wide band means the model is unsure: that width is the spread.' },
];

/**
 * The evaluation plot as the Chap modeling app shows it (its `ComparisonPlot` block, one location, one model),
 * fed with a teaching backtest, and a legend underneath so a presenter can point at each part.
 */
export const ChapEvaluationPlot = ({ data, baseline = 'seasonal_shift_persistence', testYear = '2025', legend = true }: {
    data: CaseSeries; baseline?: BaselineId; testYear?: string; legend?: boolean;
}) => {
    const view = useMemo(() => toChapEvaluation(data, baseline, testYear), [data, baseline, testYear]);
    const maxY = useMemo(() => (view ? getStableMaxYByOrgUnitId([view])[data.id] : undefined), [view, data.id]);
    if (!view) {
        return <p className="muted">This data has no monthly cases to test on in {testYear}. Pick the synthetic district to see the plot.</p>;
    }
    return (
        <div className="chap-plot">
            <ComparisonPlot orgUnitsData={view.evaluation[0]} nameLabel="Evaluation" maxY={maxY} />
            {legend && <ul className="chap-plot-legend">
                {LEGEND.map(part => (
                    <li key={part.name}>
                        <span className={`swatch ${part.swatch}`} aria-hidden="true" />
                        <span>
                            <strong>{part.name}</strong>
                            <span>{part.text}</span>
                        </span>
                    </li>
                ))}
                <li className="chap-plot-how">
                    To judge it, compare blue with orange: close, and most orange points inside the band. Each blue point was forecast 1 to 3
                    months ahead; Chap shows one split period at a time, here the four of {testYear} are joined.
                </li>
            </ul>}
        </div>
    );
};
