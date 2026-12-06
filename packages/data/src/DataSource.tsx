import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DataSetInfo } from '@chap-blocks/api';
import i18n from '@dhis2/d2-i18n';
import { chapReader, DEFAULT_CHAP_SETTINGS, listChapDatasets, loadChapDataset, type ChapSettings } from './chap';
import { seriesFromDataset, type PresentationDataset } from './format';
import { SYNTHETIC_DATASET } from './synthetic';

export type SourceChoice = { kind: 'synthetic' } | { kind: 'chap'; settings: ChapSettings; datasetId: number };

export type DatasetState =
    | { status: 'loading'; dataset: PresentationDataset }
    | { status: 'ready'; dataset: PresentationDataset }
    | { status: 'error'; dataset: PresentationDataset; error: string };

interface DataSourceContext {
    choice: SourceChoice;
    setChoice: (choice: SourceChoice) => void;
    orgUnit?: string;
    setOrgUnit: (orgUnit: string) => void;
    state: DatasetState;
    /** What slides show without a live Chap dataset: a dataset saved from Chap, or the synthetic example. */
    fallback: PresentationDataset;
}

const Context = createContext<DataSourceContext | null>(null);
const STORAGE_KEY = 'learning-material:source';
const TOKEN_KEY = 'learning-material:token';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The choice survives a reload. The URL and dataset go to localStorage; a token only to sessionStorage. */
const readChoice = (): SourceChoice => {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
        if (saved?.kind === 'chap' && typeof saved.baseUrl === 'string' && Number.isInteger(saved.datasetId)) {
            return { kind: 'chap', datasetId: saved.datasetId, settings: { baseUrl: saved.baseUrl, token: sessionStorage.getItem(TOKEN_KEY) ?? undefined } };
        }
    } catch {
        // Storage can be unavailable (private windows, blocked site data): fall back to synthetic data.
    }
    return { kind: 'synthetic' };
};

const saveChoice = (choice: SourceChoice) => {
    try {
        if (choice.kind === 'synthetic') {
            localStorage.removeItem(STORAGE_KEY);
            return;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ kind: 'chap', baseUrl: choice.settings.baseUrl, datasetId: choice.datasetId }));
        if (choice.settings.token) sessionStorage.setItem(TOKEN_KEY, choice.settings.token);
        else sessionStorage.removeItem(TOKEN_KEY);
    } catch {
        // Not persisting is fine; the choice still applies until reload.
    }
};

/**
 * Lets the slides inside it read the presenter's chosen data: `fallback` (a dataset saved from Chap with
 * `pnpm snapshot`, or in older material the synthetic example) or a live dataset from a Chap Core server.
 * While Chap loads or fails, slides keep showing `fallback`.
 */
export const DataSourceProvider = ({ children, fallback = SYNTHETIC_DATASET }: { children: ReactNode; fallback?: PresentationDataset }) => {
    const [choice, setChoiceState] = useState<SourceChoice>(readChoice);
    const [orgUnit, setOrgUnit] = useState<string>();
    const [state, setState] = useState<DatasetState>({ status: 'ready', dataset: fallback });

    useEffect(() => {
        if (choice.kind === 'synthetic') {
            setState({ status: 'ready', dataset: fallback });
            return;
        }
        let cancelled = false;
        setState({ status: 'loading', dataset: fallback });
        loadChapDataset(chapReader(choice.settings), choice.datasetId).then(
            dataset => !cancelled && setState({ status: 'ready', dataset }),
            error => !cancelled && setState({ status: 'error', dataset: fallback, error: message(error) }),
        );
        return () => {
            cancelled = true;
        };
    }, [choice, fallback]);

    const value = useMemo<DataSourceContext>(() => ({
        choice,
        setChoice: next => {
            saveChoice(next);
            setOrgUnit(undefined);
            setChoiceState(next);
        },
        orgUnit,
        setOrgUnit,
        state,
        fallback,
    }), [choice, orgUnit, state, fallback]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
};

export const useDataSource = () => {
    const context = useContext(Context);
    if (!context) throw new Error('useDataSource needs a <DataSourceProvider> around the presentation');
    return context;
};

/** The current dataset in the common format, whichever source it came from. */
export const useDataset = () => useDataSource().state.dataset;

/** One org unit's series of `feature` (the target column by default) from the current dataset. */
export const useCaseSeries = (feature?: string) => {
    const { state, orgUnit } = useDataSource();
    return useMemo(() => seriesFromDataset(state.dataset, { orgUnit, feature }), [state.dataset, orgUnit, feature]);
};

/** Top bar control: switch between synthetic data and a Chap Core dataset, and pick the org unit. */
export const DataSourceButton = () => {
    const { choice, setChoice, state, orgUnit, setOrgUnit, fallback } = useDataSource();
    const [settings, setSettings] = useState<ChapSettings>(choice.kind === 'chap' ? choice.settings : DEFAULT_CHAP_SETTINGS);
    const [datasets, setDatasets] = useState<DataSetInfo[]>();
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);

    const connect = async () => {
        setBusy(true);
        setError(undefined);
        try {
            setDatasets(await listChapDatasets(chapReader(settings)));
        } catch (caught) {
            setError(message(caught));
        } finally {
            setBusy(false);
        }
    };

    // Short in the top bar; the dataset's name is in the tooltip and the panel.
    const chap = state.dataset.source === 'chap';
    const label = chap ? i18n.t('Data: Chap') : i18n.t('Data: synthetic');
    const about = chap
        ? i18n.t('Chap: {{name}}. Where the numbers on the slides come from', { name: state.dataset.name })
        : i18n.t('Synthetic data. Where the numbers on the slides come from');
    return (
        <details className="data-source">
            <summary className="icon-button" title={about}>
                {state.status === 'loading' ? i18n.t('Loading…') : label}
            </summary>
            <div className="data-source-panel">
                <fieldset className="data-source-kind">
                    <legend>{i18n.t('Data')}</legend>
                    <label>
                        <input type="radio" checked={choice.kind === 'synthetic'} onChange={() => setChoice({ kind: 'synthetic' })} />
                        {fallback.source === 'chap'
                            ? i18n.t('Saved from Chap: {{name}} (works offline)', { name: fallback.name })
                            : i18n.t('Synthetic example (works offline)')}
                    </label>
                    <label>
                        <input type="radio" checked={choice.kind === 'chap'} readOnly onClick={() => void connect()} />
                        {i18n.t('A dataset in Chap Core')}
                    </label>
                </fieldset>
                <label className="field">
                    <span className="field-label">{i18n.t('Chap API URL')}</span>
                    <input type="text" value={settings.baseUrl} onChange={event => setSettings({ ...settings, baseUrl: event.target.value })} />
                </label>
                <label className="field">
                    <span className="field-label">{i18n.t('Token (kept for this browser tab only)')}</span>
                    <input type="password" autoComplete="off" value={settings.token ?? ''} onChange={event => setSettings({ ...settings, token: event.target.value })} />
                </label>
                <button type="button" className="button" onClick={() => void connect()} disabled={busy}>
                    {busy ? i18n.t('Connecting…') : i18n.t('List datasets')}
                </button>
                {error && <p className="data-source-error" role="alert">{i18n.t('Could not reach Chap: {{error}}', { error })}</p>}
                {state.status === 'error' && (
                    <p className="data-source-error" role="alert">
                        {fallback.source === 'chap'
                            ? i18n.t('Could not load the dataset: {{error}}. Showing the saved data.', { error: state.error })
                            : i18n.t('Could not load the dataset: {{error}}. Showing synthetic data.', { error: state.error })}
                    </p>
                )}
                {datasets && (
                    <label className="field">
                        <span className="field-label">{i18n.t('Dataset')}</span>
                        <select
                            value={choice.kind === 'chap' ? choice.datasetId : ''}
                            onChange={event => setChoice({ kind: 'chap', settings, datasetId: Number(event.target.value) })}
                        >
                            <option value="" disabled>{i18n.t('Pick a dataset')}</option>
                            {datasets.map(dataset => <option key={dataset.id ?? dataset.name} value={dataset.id ?? ''}>{dataset.name}</option>)}
                        </select>
                    </label>
                )}
                {state.dataset.orgUnits.length > 1 && (
                    <label className="field">
                        <span className="field-label">{i18n.t('Org unit')}</span>
                        <select value={orgUnit ?? state.dataset.orgUnits[0].id} onChange={event => setOrgUnit(event.target.value)}>
                            {state.dataset.orgUnits.map(unit => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                        </select>
                    </label>
                )}
            </div>
        </details>
    );
};
