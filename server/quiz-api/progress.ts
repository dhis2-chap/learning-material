// How far a participant has got in the Modeling App, read from a training Chap Core. The participant starts the
// decision name with a label of their own (such as Heron42 or their first name); the decision name becomes the
// dataset's name, the guided setup names its evaluation after it, and the prediction setup is found through its
// evaluation, so the decision name is the only name that has to carry the label. Read with a `viewer` token held by this service:
// it can list datasets, backtests and prediction setups, and change nothing.

/** A practice label: one word of letters (any script, with its marks) and digits, matched at the start of a name, case ignored. */
export const LABEL = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]{1,23}$/u;
const WORD = /[\p{L}\p{M}\p{N}]/u;

export type Stage = 'none' | 'imported' | 'evaluated' | 'setup';
export const STAGES: Stage[] = ['none', 'imported', 'evaluated', 'setup'];

/** The fields read from Chap Core's lists, as its API returns them. */
export interface ChapDataset {
    id?: number | null;
    name: string;
    created?: string | null;
    orgUnits?: string[] | null;
    firstPeriod?: string | null;
    lastPeriod?: string | null;
    periodType?: string | null;
    covariates?: string[];
}

export interface ChapBacktest {
    id: number;
    datasetId: number;
    name?: string | null;
    modelId: string;
    created?: string | null;
    nPeriods?: number;
    configuredModel?: { name: string } | null;
    predictionSetupId?: number | null;
    specificationId?: number;
}

/** A reference model on a specification: one of Chap's built-in baselines, or a comparison model. */
interface ChapReference {
    status: string;
    configuredModel: { id: number; name: string; modelTemplate?: { name?: string; displayName?: string | null } };
}

/**
 * A backtest specification: the evaluations run with the same data and settings, each with its comparisons with the
 * reference models, and the metric catalogue the Modeling App ranks and compares by.
 */
export interface ChapSpecification {
    id: number;
    defaultBaselineModel?: string;
    baselines?: ChapReference[];
    comparisonModels?: ChapReference[] | null;
    backtests?: { id: number; aggregateMetrics?: Record<string, number>; comparisons?: { configuredModelId: number; values: Record<string, number | null> }[] }[];
    metrics?: { id: string; displayName: string; sortOrder: number; isSelected: boolean; comparisonOp?: string | null }[];
}

export interface ChapSetup {
    id: number;
    name: string;
    created?: string | null;
    backtestId: number;
    configuredModel?: { name: string } | null;
}

export interface ChapLists {
    datasets: ChapDataset[];
    backtests: ChapBacktest[];
    setups: ChapSetup[];
}

export interface ProgressReport {
    label: string;
    stage: Stage;
    datasets: {
        name: string;
        created: string | null;
        orgUnits: number;
        firstPeriod: string | null;
        lastPeriod: string | null;
        periodType: string | null;
        covariates: string[];
    }[];
    evaluations: {
        name: string;
        dataset: string;
        model: string;
        horizon: number | null;
        created: string | null;
        /**
         * The Modeling App's "Does it beat a simple baseline?": the evaluation against the specification's default
         * baseline, on the first default metric. `value` is positive when the model did better; with `ratio` it is a
         * share (0.2 is 20% better). Null until Chap has scored the baseline.
         */
        comparison: { metric: string; baseline: string; value: number; ratio: boolean } | null;
    }[];
    setups: { name: string; model: string; created: string | null }[];
}

/** Whether a name starts with the label as a word of its own: "Heron42 dengue" and "heron42-dengue" do, "Heron420 dengue" does not. */
export const startsWithLabel = (name: string | null | undefined, label: string) => {
    const trimmed = (name ?? '').trim();
    return trimmed.toLowerCase().startsWith(label.toLowerCase()) && !WORD.test(trimmed.charAt(label.length));
};

// As the Modeling App reads them (chap-frontend: metricCatalog.ts, referenceModels.ts, GuidedSetupPage/ModelTrustCheck.tsx).
const HIDDEN_METRIC_IDS = ['example_metric', 'sample_count'];
const HEADLINE_METRIC_IDS = ['crps_log1p', 'winkler_score_25_75_log1p', 'mae', 'rmse', 'mape', 'coverage_10_90'];

/** The metric the guided setup's check uses: the first of the default metrics, in the catalogue's order. */
export const defaultMetric = (specification: ChapSpecification) => {
    const catalog = specification.metrics ?? [];
    const rank = (id: string) => {
        const configured = catalog.find(metric => metric.id === id)?.sortOrder;
        if (configured != null) return configured;
        const headline = HEADLINE_METRIC_IDS.indexOf(id);
        return headline === -1 ? Infinity : 1e6 + headline;
    };
    const ids = [...new Set((specification.backtests ?? []).flatMap(run => Object.keys(run.aggregateMetrics ?? {})))]
        .filter(id => !HIDDEN_METRIC_IDS.includes(id))
        .sort((a, b) => (rank(a) - rank(b)) || a.localeCompare(b));
    const selected = ids.filter(id => catalog.find(metric => metric.id === id)?.isSelected);
    const id = (selected.length ? selected : ids.filter(item => HEADLINE_METRIC_IDS.includes(item)))[0];
    return id ? { id, info: catalog.find(metric => metric.id === id) } : undefined;
};

/** The reference the app compares with: the default baseline once scored, else the first scored, else the first. */
export const defaultReference = (specification: ChapSpecification) => {
    const references = [...specification.baselines ?? [], ...specification.comparisonModels ?? []];
    const scored = references.filter(reference => reference.status === 'done');
    return scored.find(reference => reference.configuredModel.modelTemplate?.name === specification.defaultBaselineModel) ?? scored[0] ?? references[0];
};

/** One evaluation against the default baseline, as the guided setup's check shows it. */
export const compareWithBaseline = (specification: ChapSpecification | undefined, backtestId: number): ProgressReport['evaluations'][number]['comparison'] => {
    if (!specification) return null;
    const metric = defaultMetric(specification);
    const reference = defaultReference(specification);
    if (!metric || !reference) return null;
    const run = specification.backtests?.find(item => item.id === backtestId);
    const value = run?.comparisons?.find(item => item.configuredModelId === reference.configuredModel.id)?.values[metric.id];
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    return {
        metric: metric.info?.displayName ?? metric.id,
        baseline: reference.configuredModel.modelTemplate?.displayName || reference.configuredModel.name,
        value,
        ratio: metric.info?.comparisonOp === 'skill_ratio',
    };
};

const byCreated = <T extends { created?: string | null }>(a: T, b: T) => (a.created ?? '').localeCompare(b.created ?? '');

/** What one label has in Chap Core: its data, the evaluations on that data, and the prediction setups made from them. */
export const matchLabel = (label: string, lists: ChapLists) => {
    const datasets = lists.datasets.filter(dataset => startsWithLabel(dataset.name, label)).sort(byCreated);
    const datasetIds = new Set(datasets.map(dataset => dataset.id));
    const backtests = lists.backtests
        .filter(backtest => datasetIds.has(backtest.datasetId) || startsWithLabel(backtest.name, label))
        .sort(byCreated);
    const backtestIds = new Set(backtests.map(backtest => backtest.id));
    const setups = lists.setups
        .filter(setup => backtestIds.has(setup.backtestId) || startsWithLabel(setup.name, label))
        .sort(byCreated);
    return { datasets, backtests, setups };
};

/** The report for one label, with the baseline comparison when the specifications of its backtests are given. */
export const summarizeProgress = (label: string, lists: ChapLists, specifications = new Map<number, ChapSpecification>()): ProgressReport => {
    const { datasets, backtests, setups } = matchLabel(label, lists);
    const datasetName = new Map(lists.datasets.map(dataset => [dataset.id, dataset.name]));
    const stage: Stage = setups.length ? 'setup' : backtests.length ? 'evaluated' : datasets.length ? 'imported' : 'none';
    return {
        label: label.toUpperCase(),
        stage,
        datasets: datasets.map(dataset => ({
            name: dataset.name,
            created: dataset.created ?? null,
            orgUnits: dataset.orgUnits?.length ?? 0,
            firstPeriod: dataset.firstPeriod ?? null,
            lastPeriod: dataset.lastPeriod ?? null,
            periodType: dataset.periodType ?? null,
            covariates: dataset.covariates ?? [],
        })),
        evaluations: backtests.map(backtest => ({
            name: backtest.name ?? '',
            dataset: datasetName.get(backtest.datasetId) ?? '',
            model: backtest.configuredModel?.name ?? backtest.modelId,
            horizon: backtest.nPeriods ?? null,
            created: backtest.created ?? null,
            comparison: backtest.specificationId != null ? compareWithBaseline(specifications.get(backtest.specificationId), backtest.id) : null,
        })),
        setups: setups.map(setup => ({
            name: setup.name,
            model: setup.configuredModel?.name ?? '',
            created: setup.created ?? null,
        })),
    };
};

/** The label a name starts with: its first word. */
export const leadingLabel = (name: string | null | undefined) => {
    const word = (name ?? '').trim().split(/[^\p{L}\p{M}\p{N}]/u)[0];
    return LABEL.test(word) ? word.toUpperCase() : null;
};

/** Every label found in Chap Core, for trainers: what each has, with when it got there. Labels come from the decision
 * names (the datasets' names), the one name every participant enters. */
export const overview = (lists: ChapLists) => {
    const labels = new Set<string>();
    for (const item of lists.datasets) {
        const label = leadingLabel(item.name);
        if (label) labels.add(label);
    }
    return [...labels].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(label => {
        const report = summarizeProgress(label, lists);
        return {
            label,
            stage: report.stage,
            imported: report.datasets[0]?.created ?? null,
            evaluated: report.evaluations[0]?.created ?? null,
            setup: report.setups[0]?.created ?? null,
            datasets: report.datasets.map(dataset => dataset.name),
            models: [...new Set(report.evaluations.map(evaluation => evaluation.model))],
            setups: report.setups.map(setup => `${setup.name} (${setup.model})`),
        };
    });
};

export interface ChapReader {
    /** The three lists, read at most once every `ttl` milliseconds however many people check at once. */
    read: () => Promise<ChapLists>;
    /** One backtest specification, with its evaluations' comparisons with the baselines; cached the same way. */
    specification?: (id: number) => Promise<ChapSpecification>;
}

/** The specifications of a report's backtests. One that cannot be read is left out: the comparison then shows nothing. */
export const readSpecifications = async (reader: ChapReader, lists: ChapLists, ids: number[]) => {
    const found = new Map<number, ChapSpecification>();
    if (!reader.specification) return found;
    const wanted = [...new Set(ids)].slice(0, 10);
    await Promise.all(wanted.map(async id => {
        try {
            found.set(id, await reader.specification!(id));
        } catch {
            // Shown without a comparison.
        }
    }));
    return found;
};

/** Reads the lists from Chap Core with a read-only token. */
export const chapReader = ({ url, token, ttl = 15_000, fetchFn = fetch, now = Date.now }: {
    url: string;
    token: string;
    ttl?: number;
    fetchFn?: typeof fetch;
    now?: () => number;
}): ChapReader => {
    const base = url.replace(/\/+$/, '');
    const get = async <T>(path: string): Promise<T> => {
        const response = await fetchFn(`${base}${path}`, {
            headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`Chap Core answered ${response.status} for ${path}`);
        return await response.json() as T;
    };
    let cached: { at: number; lists: Promise<ChapLists> } | undefined;
    const specifications = new Map<number, { at: number; value: Promise<ChapSpecification> }>();
    return {
        specification: id => {
            const hit = specifications.get(id);
            if (hit && now() - hit.at < ttl) return hit.value;
            if (specifications.size > 500) specifications.clear();
            const value = get<ChapSpecification>(`/v1/crud/backtest-specifications/${id}`);
            const entry = { at: now(), value };
            specifications.set(id, entry);
            value.catch(() => { if (specifications.get(id) === entry) specifications.delete(id); });
            return value;
        },
        read: () => {
            if (cached && now() - cached.at < ttl) return cached.lists;
            const lists = Promise.all([
                get<ChapDataset[]>('/v1/crud/datasets'),
                get<ChapBacktest[]>('/v1/crud/backtests'),
                get<ChapSetup[]>('/v1/crud/prediction-setups'),
            ]).then(([datasets, backtests, setups]) => ({ datasets, backtests, setups }));
            const entry = { at: now(), lists };
            cached = entry;
            // A failed read is not kept: the next check tries again.
            lists.catch(() => { if (cached === entry) cached = undefined; });
            return lists;
        },
    };
};
