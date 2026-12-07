import { i18n } from '@learning-material/deck/i18n';

/** The training DHIS2, if the answers service does not say otherwise. */
export const TRAINING_DHIS2 = 'https://climate.im.dhis2.org/chap-learning';
const APP = '/apps/dhis2-chapmodeling-app';

/** Where a button opens the Modeling App: a new guided setup, the list of setups to continue one, or the trainer's Example. */
export type AppTarget = 'new' | 'setups' | 'example';

/** The trainer's “Example dengue staffing” in the training Chap: its data and its setup (4 periods, 35 splits, step 1). */
export const EXAMPLE = { datasetId: 4, specificationId: 5 };

/** The decision name for Task 1, with the participant's label at the start. */
export const decisionName = (label: string) => i18n.t('{{label}} dengue staffing', { label });

/**
 * The address in the Modeling App. A new setup carries the decision name as `name`, which a Modeling App that reads it
 * puts in "Decision to support"; others ignore it.
 */
export const appLink = (base: string, target: AppTarget, decision?: string) => target === 'new'
    ? `${base}${APP}#/guided/data?import=true${decision ? `&name=${encodeURIComponent(decision)}` : ''}`
    : target === 'example'
        ? `${base}${APP}#/guided/model?datasetId=${EXAMPLE.datasetId}&specificationId=${EXAMPLE.specificationId}`
        : `${base}${APP}#/guided`;

/** Whether two hosts are on the same site (dhis2.org), so a DHIS2 sign-in made from here keeps its cookie. */
export const sameSite = (a: string, b: string) => {
    const site = (host: string) => host.split('.').slice(-2).join('.');
    return site(a) === site(b);
};
