import { i18n } from '@learning-material/deck/i18n';
import type { ProgressReport } from './progress';

/** The training DHIS2, if the answers service does not say otherwise. */
export const TRAINING_DHIS2 = 'https://climate.im.dhis2.org/chap-learning';
const APP = '/apps/dhis2-chapmodeling-app';

/**
 * Where a button opens the Modeling App: a new guided setup, a step of the participant's own setup (Evaluate, or
 * Create prediction setup), or the trainer's Example.
 */
export type AppTarget = 'new' | 'evaluate' | 'model' | 'example';

/** A setup in the Modeling App's guided setup: its data and, once it has been evaluated, its backtest specification. */
export interface Setup { datasetId: number; specificationId: number | null }

/**
 * The participant's setup for a step, from what the training Chap has under their label. Evaluate opens the newest
 * data, as the check of Task 1 reads it, in the setup it was last evaluated in; Create prediction setup opens the setup
 * of the newest evaluation. Undefined when there is nothing yet, or the server does not give ids.
 */
export const findSetup = (report: Pick<ProgressReport, 'datasets' | 'evaluations'>, step: 'evaluate' | 'model'): Setup | undefined => {
    const evaluated = report.evaluations.filter(evaluation => evaluation.datasetId != null);
    if (step === 'model' && evaluated.length) {
        const newest = evaluated.at(-1)!;
        return { datasetId: newest.datasetId!, specificationId: newest.specificationId ?? null };
    }
    const datasetId = report.datasets.at(-1)?.id;
    if (datasetId == null) return undefined;
    const specificationId = evaluated.filter(evaluation => evaluation.datasetId === datasetId && evaluation.specificationId != null).at(-1)?.specificationId ?? null;
    return { datasetId, specificationId };
};

/** The trainer's “Example dengue staffing” in the training Chap: its data and its setup (4 periods, 35 splits, step 1). */
export const EXAMPLE = { datasetId: 4, specificationId: 5 };

/**
 * What Task 1's button opens: the participant's own setup when their label has data already, so that coming back to
 * Task 1 does not make a second setup with the same name; else, or when the check could not tell, a new setup.
 */
export const startTarget = (report: Pick<ProgressReport, 'datasets'> | undefined): AppTarget => (report?.datasets.length ? 'evaluate' : 'new');

/** The decision name for Task 1, with the participant's label at the start. */
export const decisionName = (label: string) => i18n.t('{{label}} dengue staffing', { label });

/**
 * The address in the Modeling App. A new setup carries the decision name as `name`, which a Modeling App that reads it
 * puts in "Decision to support"; others ignore it. A step of the participant's setup opens that setup at the step; the
 * app opens the step before it instead when the setup is not that far yet. Without a setup, the list of setups.
 */
export const appLink = (base: string, target: AppTarget, decision?: string, setup?: Setup) => {
    if (target === 'new') return `${base}${APP}#/guided/data?import=true${decision ? `&name=${encodeURIComponent(decision)}` : ''}`;
    if (target === 'example') return `${base}${APP}#/guided/model?datasetId=${EXAMPLE.datasetId}&specificationId=${EXAMPLE.specificationId}`;
    if (!setup) return `${base}${APP}#/guided`;
    const specification = setup.specificationId != null ? `&specificationId=${setup.specificationId}` : '';
    return `${base}${APP}#/guided/${target}?datasetId=${setup.datasetId}${specification}`;
};

/** Whether two hosts are on the same site (dhis2.org), so a DHIS2 sign-in made from here keeps its cookie. */
export const sameSite = (a: string, b: string) => {
    const site = (host: string) => host.split('.').slice(-2).join('.');
    return site(a) === site(b);
};
