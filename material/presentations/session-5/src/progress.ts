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

/** The data the exercise asks for. */
export const EXPECTED = { first: '202001', last: '202412', covariates: ['rainfall', 'mean_temperature'], horizon: 2 };

/** A month as YYYYMM, from "2020-01", "202001" or "2020-01-01". Weeks and other periods give null. */
export const month = (period: string | null) => {
    const match = /^(\d{4})-?(\d{2})(?:-\d{2})?$/.exec(period ?? '');
    return match ? match[1] + match[2] : null;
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

/** The guess options, in the order of the question (questions.ts, GUESS), as verdicts; the last is "no idea". */
export const GUESS_VERDICTS: (Verdict | null)[] = ['better', 'same', 'worse', null];

export interface Check {
    ok: boolean;
    text: string;
}

/** What to tell the participant after a task: what Chap Core has, and what to fix in the Modeling App. */
export const taskChecks = (report: ProgressReport, task: Task): Check[] => {
    const label = report.label;
    const dataset = report.datasets.at(-1);
    if (!dataset) {
        return [{ ok: false, text: i18n.t('Nothing found whose “Decision to support” starts with {{label}}. Finish the import, and check that it starts with your label.', { label }) }];
    }
    if (task === 'data') {
        const first = month(dataset.firstPeriod);
        const last = month(dataset.lastPeriod);
        const missing = EXPECTED.covariates.filter(name => !dataset.covariates.includes(name));
        const names = { rainfall: i18n.t('rainfall'), mean_temperature: i18n.t('air temperature') } as Record<string, string>;
        return [
            { ok: true, text: i18n.t('Found “{{name}}” with {{count}} places.', { name: dataset.name, count: dataset.orgUnits }) },
            first && last && first <= EXPECTED.first && last >= EXPECTED.last
                ? { ok: true, text: i18n.t('Months {{first}} to {{last}}.', { first: dataset.firstPeriod, last: dataset.lastPeriod }) }
                : { ok: false, text: i18n.t('Periods {{first}} to {{last}}. The exercise uses monthly data from January 2020 to December 2024.', { first: dataset.firstPeriod ?? '?', last: dataset.lastPeriod ?? '?' }) },
            missing.length
                ? { ok: false, text: i18n.t('Missing {{names}}. Map rainfall and air temperature when you import.', { names: missing.map(name => names[name]).join(', ') }) }
                : { ok: true, text: i18n.t('Has rainfall and air temperature.') },
        ];
    }
    if (task === 'evaluate') {
        if (!report.evaluations.length) {
            return [{ ok: false, text: i18n.t('No finished evaluation on “{{name}}” yet. If you started one, it may still be running: check again in a few minutes.', { name: dataset.name }) }];
        }
        return report.evaluations.flatMap(evaluation => [
            evaluation.horizon === EXPECTED.horizon
                ? { ok: true, text: i18n.t('{{model}} forecast two months ahead in the evaluation.', { model: evaluation.model }) }
                : { ok: false, text: i18n.t('{{model}} forecast {{count}} periods ahead in the evaluation. The exercise uses two months.', { model: evaluation.model, count: evaluation.horizon ?? '?' }) },
            evaluation.comparison
                ? { ok: true, text: i18n.t('Compared with a simple baseline on {{metric}}, as in the Modeling App’s “Does it beat a simple baseline?”.', { metric: evaluation.comparison.metric }) }
                : { ok: false, text: i18n.t('The comparison with a simple baseline is not ready yet. Chap scores the baselines after your evaluation.') },
        ]);
    }
    if (!report.setups.length) {
        return [{ ok: false, text: i18n.t('No prediction setup yet. If you decided to hold off, that is a valid outcome: say why in the feedback.') }];
    }
    return report.setups.map(setup => ({ ok: true, text: i18n.t('Prediction setup “{{name}}” uses {{model}}.', { name: setup.name, model: setup.model }) }));
};

/** Where the participant is, in words. */
export const STAGE_TEXT: Record<Stage, string> = {
    none: N_('Nothing in Chap yet'),
    imported: N_('Data imported'),
    evaluated: N_('Model evaluated'),
    setup: N_('Prediction setup created'),
};
