import { useEffect, useMemo, useState } from 'react';
import { ComparisonPlot } from '@chap-blocks/ui';
import { i18n, QUIZ_API, useExporting } from '@learning-material/deck';
import { type EvaluationPlotData, noticeOptions, sharedMaxY, weeksAhead } from './forecastsAhead';
import { usePracticeLabel } from './label';
import { modelName } from './progress';
import './progress.css';

/** The trainer's finished setup, under the label its decision name starts with. */
const EXAMPLE = 'Example';

type State =
    | { status: 'loading'; plot?: EvaluationPlotData }
    | { status: 'done'; plot: EvaluationPlotData }
    | { status: 'error'; message: string; plot?: EvaluationPlotData };

const fetchPlot = async (label: string, orgUnit: string | null): Promise<EvaluationPlotData | string> => {
    const params = new URLSearchParams({ label });
    if (orgUnit) params.set('orgUnit', orgUnit);
    try {
        const response = await fetch(`${QUIZ_API}/progress/evaluation?${params}`, { cache: 'no-store' });
        if (response.ok) return await response.json() as EvaluationPlotData;
        if (response.status === 429) return i18n.t('Too many checks. Wait a minute and try again.');
        if (response.status === 503) return i18n.t('The plot is not available right now. Look at the evaluation in the Modeling App instead.');
        return i18n.t('The training Chap did not answer. Try again in a minute.');
    } catch {
        return i18n.t('Could not reach the server. Check your connection and try again.');
    }
};

/**
 * The participant's own evaluation, drawn as the Modeling App draws it: each model side by side for one province, the
 * forecasts made a chosen number of weeks before the week they are for, against what was reported. They pick the
 * province and the weeks of notice.
 */
export const EvaluationPlot = () => {
    const exporting = useExporting();
    const [own] = usePracticeLabel();
    const [example, setExample] = useState(false);
    const label = example ? EXAMPLE : own;
    const [orgUnit, setOrgUnit] = useState<string | null>(null);
    const [notice, setNotice] = useState<number | null>(null);
    const [state, setState] = useState<State>({ status: 'loading' });

    useEffect(() => {
        if (exporting) return;
        let stopped = false;
        setState(previous => ({ status: 'loading', plot: 'plot' in previous ? previous.plot : undefined }));
        void fetchPlot(label, orgUnit).then(result => {
            if (stopped) return;
            setState(previous => typeof result === 'string'
                ? { status: 'error', message: result, plot: 'plot' in previous ? previous.plot : undefined }
                : { status: 'done', plot: result });
        });
        return () => { stopped = true; };
    }, [label, orgUnit, exporting]);

    const plot = 'plot' in state ? state.plot : undefined;
    const options = useMemo(() => (plot ? noticeOptions(plot) : []), [plot]);
    // The notice chosen, else the longest: the four weeks the province needs to get staff ready.
    const shown = notice !== null && options.includes(notice) ? notice : options.at(-1) ?? null;
    const view = useMemo(() => (plot && shown !== null ? weeksAhead(plot, shown) : null), [plot, shown]);

    if (exporting) {
        return <p className="progress-check muted">{i18n.t('Your evaluation is drawn here, province by province.')}</p>;
    }
    if (state.status === 'loading' && !plot) return <p className="muted">{i18n.t('Reading your evaluation…')}</p>;
    if (!plot || !plot.evaluations.length) {
        return (
            <div className="evaluation-plot-empty">
                {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
                {plot && <p>{i18n.t('No finished evaluation under {{label}} yet. Go back to the check, or look at the trainer’s example.', { label })}</p>}
                {!example && <button type="button" className="button" onClick={() => { setOrgUnit(null); setExample(true); }}>
                    {i18n.t('Show the example evaluation')}
                </button>}
            </div>
        );
    }
    const unit = plot.orgUnits.find(item => item.id === plot.orgUnit);
    return (
        <div className="evaluation-plot">
            <div className="evaluation-plot-controls">
                <label className="evaluation-plot-province">
                    <span>{i18n.t('Province')}</span>
                    <select value={plot.orgUnit ?? ''} onChange={event => setOrgUnit(event.target.value)}>
                        {plot.orgUnits.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <div className="evaluation-plot-ahead">
                    <span>{i18n.t('Weeks of notice')}</span>
                    <div className="segmented" role="radiogroup" aria-label={i18n.t('Weeks of notice')}>
                        {options.map(weeks => (
                            <button key={weeks} type="button" role="radio" aria-checked={weeks === shown}
                                className={weeks === shown ? 'segment segment-on' : 'segment'} onClick={() => setNotice(weeks)}>
                                {weeks}
                            </button>
                        ))}
                    </div>
                </div>
                {state.status === 'loading' && <span className="muted">{i18n.t('Loading…')}</span>}
                {example && <span className="muted">{i18n.t('The trainer’s example')}</span>}
            </div>
            {state.status === 'error' && <p className="data-source-error">{state.message}</p>}
            {view && unit ? (
                <div className="chap-plot evaluation-plot-chart">
                    <ComparisonPlot maxY={sharedMaxY(view.models)} orgUnitsData={{
                        orgUnitId: unit.id,
                        orgUnitName: unit.name,
                        models: view.models.map(model => ({ modelName: modelName(model.model), data: model.data })),
                    }} />
                </div>
            ) : <p className="muted">{i18n.t('Nothing to draw for this province.')}</p>}
            <p className="evaluation-plot-legend">
                <span className="swatch swatch-observed" aria-hidden="true" />{i18n.t('Reported cases')}
                <span className="swatch swatch-median" aria-hidden="true" />{i18n.t('Median forecast')}
                <span className="swatch swatch-mid" aria-hidden="true" />{i18n.t('50% interval')}
                <span className="swatch swatch-wide" aria-hidden="true" />{i18n.t('80% interval')}
            </p>
        </div>
    );
};
