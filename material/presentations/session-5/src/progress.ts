import { i18n, N_ } from '@learning-material/deck/i18n';

// What the training Chap Core has for a practice label, as /quiz-api/progress reports it (server/quiz-api/progress.ts),
// and what each task expects to find there.

export type Stage = 'none' | 'imported' | 'evaluated' | 'setup';
export type Task = 'data' | 'evaluate' | 'setup';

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
        /** The Modeling App's "Does it beat a simple baseline?": positive is better; with `ratio` a share (0.2 is 20%). */
        comparison: { metric: string; baseline: string; value: number; ratio: boolean } | null;
    }[];
    setups: { name: string; model: string; created: string | null }[];
}

/** The data the exercise asks for: weekly, every week of the training data, with its two covariates. */
export const EXPECTED = { first: '2018W01', last: '2026W46', covariates: ['mean_temperature', 'population'], horizon: 4, provinces: 18 };

/** A week as YYYYWww, from "2018W01" or "2018W1" (Chap and DHIS2 write both). Months and other periods give null. */
export const week = (period: string | null) => {
    const match = /^(\d{4})-?W(\d{1,2})$/.exec(period ?? '');
    return match ? `${match[1]}W${match[2].padStart(2, '0')}` : null;
};

export type Verdict = 'better' | 'same' | 'worse';

/** As the Modeling App's check reads a comparison: any gain is better, exactly zero is the same. */
export const verdict = (value: number): Verdict => (value > 0 ? 'better' : value === 0 ? 'same' : 'worse');

export const VERDICT_TEXT: Record<Verdict, string> = {
    better: N_('better'),
    same: N_('about the same'),
    worse: N_('worse'),
};

/** The comparison in the Modeling App's words: "Yes, 12% better than seasonal shift persistence". */
export const comparisonText = ({ baseline, value, ratio }: NonNullable<ProgressReport['evaluations'][number]['comparison']>) => {
    const amount = (part: number) => ratio
        ? part.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 0 })
        : part.toLocaleString(undefined, { maximumSignificantDigits: 3 });
    return value > 0
        ? i18n.t('Yes, {{amount}} better than {{baseline}}', { amount: amount(value), baseline })
        : value === 0
            ? i18n.t('No, the same as {{baseline}}', { baseline })
            : i18n.t('No, {{amount}} worse than {{baseline}}', { amount: amount(-value), baseline });
};

/** The names the Modeling App shows for the training Chap's configured models; other names are shown as Chap gives them. */
const MODEL_NAMES: Record<string, string> = {
    'mstl_multistep_model:lao_weekly': 'MSTL + ARIMA + RF residual',
    'ewars_template:lao_weekly': 'CHAP-EWARS Model',
    'chap-mstl-arima:weekly': 'MSTL + AutoARIMA',
};

/** A configured model by the name the Modeling App shows. */
export const modelName = (id: string) => MODEL_NAMES[id] ?? id;

/** The guess options, in the order of the question (questions.ts, GUESS), as verdicts; the last is "no idea". */
export const GUESS_VERDICTS: (Verdict | null)[] = ['better', 'worse', null];

export interface Check {
    ok: boolean;
    text: string;
}

/** What to tell the participant after a task: what Chap Core has, and what to fix in the Modeling App. */
export const taskChecks = (report: ProgressReport, task: Task): Check[] => {
    const label = report.label;
    const dataset = report.datasets.at(-1);
    if (task === 'setup' && report.setups.length) {
        return report.setups.map(setup => ({ ok: true, text: i18n.t('Prediction setup “{{name}}” uses {{model}}.', { name: setup.name, model: modelName(setup.model) }) }));
    }
    if (!dataset) {
        return [{ ok: false, text: i18n.t('Nothing under {{label}} yet. Finish the import in the setup the Task 1 button opened, and keep {{label}} at the start of “Decision to support”.', { label }) }];
    }
    if (task === 'data') {
        const first = week(dataset.firstPeriod);
        const last = week(dataset.lastPeriod);
        const missing = EXPECTED.covariates.filter(name => !dataset.covariates.includes(name));
        const names = { mean_temperature: i18n.t('air temperature'), population: i18n.t('population') } as Record<string, string>;
        return [
            { ok: dataset.orgUnits >= EXPECTED.provinces, text: i18n.t('Found “{{name}}” with {{count}} of the {{total}} provinces.', { name: dataset.name, count: dataset.orgUnits, total: EXPECTED.provinces }) },
            first && last && first <= EXPECTED.first && last >= EXPECTED.last
                ? { ok: true, text: i18n.t('Weeks {{first}} to {{last}}.', { first: dataset.firstPeriod, last: dataset.lastPeriod }) }
                : { ok: false, text: i18n.t('Periods {{first}} to {{last}}. The exercise uses weekly data from week 1 of 2018 to week 46 of 2026.', { first: dataset.firstPeriod ?? '?', last: dataset.lastPeriod ?? '?' }) },
            missing.length
                ? { ok: false, text: i18n.t('Missing {{names}}. Start a new setup with the Task 1 button and add those columns before you import.', { names: missing.map(name => names[name]).join(', ') }) }
                : { ok: true, text: i18n.t('Has air temperature and population.') },
        ];
    }
    if (task === 'evaluate') {
        if (!report.evaluations.length) {
            return [{ ok: false, text: i18n.t('No finished evaluation on “{{name}}” yet. If you started one, it may still be running: check again in a few minutes.', { name: dataset.name }) }];
        }
        return report.evaluations.flatMap(evaluation => [
            evaluation.horizon === EXPECTED.horizon
                ? { ok: true, text: i18n.t('{{model}} forecast {{count}} weeks ahead in the evaluation.', { model: modelName(evaluation.model), count: EXPECTED.horizon }) }
                : { ok: false, text: i18n.t('{{model}} forecast {{count}} periods ahead in the evaluation. The exercise uses {{weeks}} weeks.', { model: modelName(evaluation.model), count: evaluation.horizon ?? '?', weeks: EXPECTED.horizon }) },
            evaluation.comparison
                ? { ok: true, text: i18n.t('Compared with a simple baseline on {{metric}}.', { metric: evaluation.comparison.metric }) }
                : { ok: false, text: i18n.t('The comparison with a simple baseline is not ready yet. Chap evaluates the baseline models in the background: check again in a minute.') },
        ]);
    }
    return [{ ok: false, text: i18n.t('No prediction setup yet. If you decided to hold off, that is a valid outcome: say why in the feedback.') }];
};

/** Where the participant is, in words. */
export const STAGE_TEXT: Record<Stage, string> = {
    none: N_('Nothing in Chap yet'),
    imported: N_('Data imported'),
    evaluated: N_('Model evaluated'),
    setup: N_('Prediction setup created'),
};
