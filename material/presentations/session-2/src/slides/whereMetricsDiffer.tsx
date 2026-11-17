import './whereMetricsDiffer.css';
import { useEffect, useMemo, useState } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { createChapClient } from '@chap-blocks/api';
import {
    ModelContrastView,
    GroupFavourites,
    MetricFavourites,
    ModelForecastCards,
    ShareByOrgUnit,
    ShareScatter,
    TopDifferences,
    metricName,
    type MetricContrast,
    type ModelContrast,
} from '@learning-material/teaching';

// Where two metrics differ, on one backtest. Reads live from Chap Core through the dev proxy (/chap-api -> CHAP_PROXY_TARGET). The educational
// endpoints are not in the generated client yet, so they are called with the client's raw request.
const chap = createChapClient({ baseUrl: '/chap-api' });
const get = <T,>(url: string, query?: Record<string, unknown>) => chap.request.request<T>({ method: 'GET', url, query });

interface BacktestChoice { id: number; name: string }

const useFetch = <T,>(load: (() => Promise<T>) | null, deps: unknown[]) => {
    const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: false });
    useEffect(() => {
        if (!load) return;
        let live = true;
        setState({ loading: true });
        load().then(data => live && setState({ data, loading: false }), (error: Error) => live && setState({ error: error.message, loading: false }));
        return () => { live = false; };
    }, deps);
    return state;
};

const Select = <T extends string | number,>({ label, value, options, onChange }: {
    label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) => (
    <label className="mc-select">
        <span>{label}</span>
        <select value={value} onChange={event => onChange((typeof value === 'number' ? Number(event.target.value) : event.target.value) as T)}>
            {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
    </label>
);

const Status = ({ loading, error }: { loading: boolean; error?: string }) =>
    error ? <p className="mc-error">{error}</p> : loading ? <p className="muted">Loading…</p> : null;

/** Pickers for backtests and metrics, and the views for the chosen pair. With `view`, only that view, without tabs. */
export const Explorer = ({ mode, view }: { mode: 'metrics' | 'models'; view?: MetricView }) => {
    const backtests = useFetch(async () => {
        const list = await chap.backtests.getBacktestsV1CrudBacktestsGet();
        return list.map(b => ({ id: b.id, name: `${b.id}: ${b.name ?? b.configuredModel?.name ?? b.modelId}` })) as BacktestChoice[];
    }, []);
    const metrics = useFetch(() => get<string[]>('/v1/educational/metric-contrast/metrics'), []);
    const [backtestId, setBacktestId] = useState(0);
    const [otherId, setOtherId] = useState(0);
    // ?a=<metric>&b=<metric> picks the metrics, handy for screenshots of the prototype.
    const params = new URLSearchParams(window.location.search);
    const [metricA, setMetricA] = useState(params.get('a') ?? (mode === 'metrics' ? 'mae' : 'crps'));
    const [metricB, setMetricB] = useState(params.get('b') ?? (mode === 'metrics' ? 'rmse' : 'crps_log1p'));

    useEffect(() => {
        const list = backtests.data ?? [];
        if (list.length && !backtestId) setBacktestId(list[0].id);
        if (list.length > 1 && !otherId) setOtherId(list[1].id);
    }, [backtests.data, backtestId, otherId]);

    const metricContrast = useFetch(
        mode === 'metrics' && backtestId ? () => get<MetricContrast>('/v1/educational/metric-contrast', { backtestId, metricA, metricB }) : null,
        [mode, backtestId, metricA, metricB],
    );
    const modelContrast = useFetch(
        mode === 'models' && backtestId && otherId
            ? () => get<ModelContrast>('/v1/educational/model-contrast', { backtestId, otherBacktestId: otherId, metricA, metricB, limit: 12 })
            : null,
        [mode, backtestId, otherId, metricA, metricB],
    );

    const backtestOptions = useMemo(() => (backtests.data ?? []).map(b => ({ value: b.id, label: b.name })), [backtests.data]);
    const metricOptions = useMemo(() => (metrics.data ?? []).map(id => ({ value: id, label: metricName(id) })), [metrics.data]);
    const nameOf = (id: number) => (backtests.data?.find(b => b.id === id)?.name ?? `Backtest ${id}`).replace(/\.nc$/, '');

    return (
        <div className="mc-explorer">
            <div className="mc-controls">
                <Select label={mode === 'models' ? 'First backtest' : 'Backtest'} value={backtestId} options={backtestOptions} onChange={setBacktestId} />
                {mode === 'models' && <Select label="Other backtest" value={otherId} options={backtestOptions} onChange={setOtherId} />}
                <Select label="Metric A" value={metricA} options={metricOptions} onChange={setMetricA} />
                <Select label="Metric B" value={metricB} options={metricOptions} onChange={setMetricB} />
            </div>
            <Status loading={backtests.loading || metrics.loading} error={backtests.error ?? metrics.error} />
            {mode === 'metrics' && (
                <>
                    <Status {...metricContrast} />
                    {metricContrast.data && (view ? <MetricViewBody view={view} contrast={metricContrast.data} /> : <MetricViews contrast={metricContrast.data} />)}
                </>
            )}
            {mode === 'models' && (
                <>
                    <Status {...modelContrast} />
                    {modelContrast.data && <ModelViews contrast={modelContrast.data} names={[nameOf(backtestId), nameOf(otherId)]} />}
                </>
            )}
        </div>
    );
};

const METRIC_VIEWS = [
    ['scatter', 'Every forecast'],
    ['bands', 'What each weighs most'],
    ['orgunit-bands', 'Org units each weighs most'],
    ['period-bands', 'Periods each weighs most'],
    ['split-bands', 'Forecast windows each weighs most'],
    ['top', 'Largest differences'],
    ['orgunits', 'By org unit'],
] as const;
export type MetricView = (typeof METRIC_VIEWS)[number][0];

const MetricViewBody = ({ view, contrast }: { view: MetricView; contrast: MetricContrast }) => (
    <>
        {view === 'scatter' && <ShareScatter contrast={contrast} />}
        {view === 'bands' && <MetricFavourites contrast={contrast} count={3} />}
        {view === 'orgunit-bands' && <GroupFavourites contrast={contrast} by="orgUnit" />}
        {view === 'period-bands' && <GroupFavourites contrast={contrast} by="period" />}
        {view === 'split-bands' && <GroupFavourites contrast={contrast} by="split" count={2} />}
        {view === 'top' && <TopDifferences contrast={contrast} count={10} />}
        {view === 'orgunits' && <ShareByOrgUnit contrast={contrast} />}
    </>
);

const MetricViews = ({ contrast }: { contrast: MetricContrast }) => {
    // ?view=<id> opens on that view, handy for screenshots of the prototype.
    const asked = new URLSearchParams(window.location.search).get('view');
    const [view, setView] = useState<MetricView>(METRIC_VIEWS.find(([id]) => id === asked)?.[0] ?? 'scatter');
    return (
        <>
            <div className="mc-tabs">
                {METRIC_VIEWS.map(([id, label]) => (
                    <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}>{label}</button>
                ))}
            </div>
            <MetricViewBody view={view} contrast={contrast} />
        </>
    );
};

const ModelViews = ({ contrast, names }: { contrast: ModelContrast; names: [string, string] }) => {
    // ?view=forecasts opens on the forecasts, handy for screenshots of the prototype.
    const [view, setView] = useState<'list' | 'forecasts'>(new URLSearchParams(window.location.search).get('view') === 'forecasts' ? 'forecasts' : 'list');
    return (
        <>
            <div className="mc-tabs">
                {([['list', 'Largest differences'], ['forecasts', 'The forecasts']] as const).map(([id, label]) => (
                    <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}>{label}</button>
                ))}
            </div>
            {view === 'list' && <ModelContrastView contrast={contrast} names={names} />}
            {view === 'forecasts' && <ModelForecastCards contrast={contrast} names={names} count={2} />}
        </>
    );
};

// The slides. They read live from Chap Core through the dev proxy, so they need CHAP_PROXY_TARGET pointed at a Chap with
// the /v1/educational endpoints (chap-core branch feat/metric-contrast) until those endpoints are on master and the
// data can be snapshotted.
export const metricFavourites: Slide = {
    title: 'What each metric weighs most',
    part: 0,
    content: () => (
        <>
            <Heading
                title="What each metric weighs most"
                lede="The forecasts each metric weighs most compared with the other one, with their bands and the real value."
            />
            <Explorer mode="metrics" view="bands" />
        </>
    ),
};

export const windowFavourites: Slide = {
    title: 'Forecast windows each metric weighs most',
    part: 0,
    content: () => (
        <>
            <Heading
                title="Forecast windows each metric weighs most"
                lede="The same for each forecast window: one org unit, one split of the backtest, all its periods ahead together."
            />
            <Explorer mode="metrics" view="split-bands" />
        </>
    ),
};
