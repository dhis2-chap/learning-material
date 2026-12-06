// How far a participant has got in the Modeling App, read from a training Chap Core. The participant puts a practice
// label (such as W17) at the start of the names they enter; the decision name becomes the dataset's name, and the
// guided setup names its evaluation and prediction setup after it. Read with a `viewer` token held by this service:
// it can list datasets, backtests and prediction setups, and change nothing.

/** A practice label: a short code such as W17, matched at the start of a name, case ignored. */
export const LABEL = /^[A-Za-z0-9]{2,12}$/;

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
    evaluations: { name: string; dataset: string; model: string; horizon: number | null; created: string | null }[];
    setups: { name: string; model: string; created: string | null }[];
}

/** Whether a name starts with the label as a word of its own: "W17 dengue" and "w17-dengue" do, "W170 dengue" does not. */
export const startsWithLabel = (name: string | null | undefined, label: string) => {
    const trimmed = (name ?? '').trim();
    return trimmed.toLowerCase().startsWith(label.toLowerCase()) && !/[A-Za-z0-9]/.test(trimmed.charAt(label.length));
};

const byCreated = <T extends { created?: string | null }>(a: T, b: T) => (a.created ?? '').localeCompare(b.created ?? '');

/** What one label has in Chap Core: its data, the evaluations on that data, and the prediction setups made from them. */
export const summarizeProgress = (label: string, lists: ChapLists): ProgressReport => {
    const datasets = lists.datasets.filter(dataset => startsWithLabel(dataset.name, label)).sort(byCreated);
    const datasetIds = new Set(datasets.map(dataset => dataset.id));
    const datasetName = new Map(lists.datasets.map(dataset => [dataset.id, dataset.name]));
    const backtests = lists.backtests
        .filter(backtest => datasetIds.has(backtest.datasetId) || startsWithLabel(backtest.name, label))
        .sort(byCreated);
    const backtestIds = new Set(backtests.map(backtest => backtest.id));
    const setups = lists.setups
        .filter(setup => backtestIds.has(setup.backtestId) || startsWithLabel(setup.name, label))
        .sort(byCreated);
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
        })),
        setups: setups.map(setup => ({
            name: setup.name,
            model: setup.configuredModel?.name ?? '',
            created: setup.created ?? null,
        })),
    };
};

/** The label a name starts with, if its first word looks like one (has a digit, as practice labels do). */
export const leadingLabel = (name: string | null | undefined) => {
    const word = (name ?? '').trim().split(/[^A-Za-z0-9]/)[0];
    return LABEL.test(word) && /\d/.test(word) ? word.toUpperCase() : null;
};

/** Every label found in Chap Core, for trainers: what each has, with when it got there. */
export const overview = (lists: ChapLists) => {
    const labels = new Set<string>();
    for (const item of [...lists.datasets, ...lists.backtests, ...lists.setups]) {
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
}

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
    return {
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
