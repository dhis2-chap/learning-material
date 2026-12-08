import { i18n, N_ } from '@learning-material/deck/i18n';

// What the setup survey asks, how a filled-in form is kept and sent, and how the team reads the answers back as rows,
// one for each DHIS2 instance, like the spreadsheet the survey replaces.

export const FORM = 'setup-survey';

/** Yes, no, or don't know; empty until picked. */
export type Has = '' | 'yes' | 'no' | 'unsure';

/** A piece of software they may have, and its version when they have it. */
export interface Installed {
    has: Has;
    version: string;
}

export type Use = '' | 'hmis' | 'climate' | 'both';

export interface Instance {
    /** What they call it, or its address. */
    name: string;
    use: Use;
    dhis2Version: string;
    modelingApp: Installed;
    capsApp: Installed;
    climateApp: Installed;
    notes: string;
}

export interface Survey {
    country: string;
    mainUser: string;
    instances: Instance[];
    chapCore: Installed;
    geoService: Has;
    capsEngine: Installed;
    predictionLevel: string;
    orgUnits: string;
}

const installed = (): Installed => ({ has: '', version: '' });

export const emptyInstance = (): Instance => ({
    name: '',
    use: '',
    dhis2Version: '',
    modelingApp: installed(),
    capsApp: installed(),
    climateApp: installed(),
    notes: '',
});

export const emptySurvey = (): Survey => ({
    country: '',
    mainUser: '',
    instances: [emptyInstance()],
    chapCore: installed(),
    geoService: '',
    capsEngine: installed(),
    predictionLevel: '',
    orgUnits: '',
});

export const HAS_LABELS: Record<Exclude<Has, ''>, string> = { yes: N_('Yes'), no: N_('No'), unsure: N_("Don't know") };
export const USE_LABELS: Record<Exclude<Use, ''>, string> = { hmis: N_('HMIS'), climate: N_('Climate data'), both: N_('Both') };

/** Only the country is required. */
export const missing = (survey: Survey): string | null =>
    survey.country.trim() ? null : i18n.t('Write the country or organisation at the top of the form.');

/** A saved draft or a submission read back, filled in with defaults so an older or partial one still opens. */
export const readSurvey = (value: unknown): Survey => {
    const base = emptySurvey();
    if (!value || typeof value !== 'object') return base;
    const input = value as Partial<Survey>;
    const str = (item: unknown) => (typeof item === 'string' ? item : '');
    const has = (item: unknown): Has => (item === 'yes' || item === 'no' || item === 'unsure' ? item : '');
    const app = (item: unknown): Installed => {
        const raw = (item && typeof item === 'object' ? item : {}) as Partial<Installed>;
        return { has: has(raw.has), version: str(raw.version) };
    };
    const instances = Array.isArray(input.instances) && input.instances.length
        ? input.instances.map((item): Instance => {
            const raw = (item && typeof item === 'object' ? item : {}) as Partial<Instance>;
            const use = raw.use === 'hmis' || raw.use === 'climate' || raw.use === 'both' ? raw.use : '';
            return {
                name: str(raw.name),
                use,
                dhis2Version: str(raw.dhis2Version),
                modelingApp: app(raw.modelingApp),
                capsApp: app(raw.capsApp),
                climateApp: app(raw.climateApp),
                notes: str(raw.notes),
            };
        })
        : base.instances;
    return {
        country: str(input.country),
        mainUser: str(input.mainUser),
        instances,
        chapCore: app(input.chapCore),
        geoService: has(input.geoService),
        capsEngine: app(input.capsEngine),
        predictionLevel: str(input.predictionLevel),
        orgUnits: str(input.orgUnits),
    };
};

/** "Yes, 7.7.0", "No", "Don't know", or empty. */
export const describeInstalled = ({ has, version }: Installed) => {
    if (!has) return '';
    const answer = i18n.t(HAS_LABELS[has]);
    return has === 'yes' && version.trim() ? `${answer}, ${version.trim()}` : answer;
};

export interface Submission {
    receivedAt: string;
    participant: string;
    answers: unknown;
}

/** The latest submission from each browser: someone who sends again has changed their answers. */
export const latestPerBrowser = (submissions: Submission[]) => {
    const seen = new Set<string>();
    return [...submissions]
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
        .filter(item => !seen.has(item.participant) && seen.add(item.participant));
};

export const COLUMNS = [
    N_('Country or organisation'),
    N_('DHIS2 instance'),
    N_('Used for'),
    N_('DHIS2 version'),
    N_('Modeling App'),
    N_('CAPS app'),
    N_('Climate App'),
    N_('Notes on this instance'),
    N_('Chap Core'),
    N_('Open Geo Service running'),
    N_('CAPS engine'),
    N_('Prediction level'),
    N_('Org units at that level'),
    N_('Main user and background'),
    N_('Sent'),
];

/** One row for each DHIS2 instance, with the answers about the whole setup repeated on each. */
export const toRows = (submission: Submission): string[][] => {
    const survey = readSurvey(submission.answers);
    return survey.instances.map(instance => [
        survey.country,
        instance.name,
        instance.use ? i18n.t(USE_LABELS[instance.use]) : '',
        instance.dhis2Version,
        describeInstalled(instance.modelingApp),
        describeInstalled(instance.capsApp),
        describeInstalled(instance.climateApp),
        instance.notes,
        describeInstalled(survey.chapCore),
        survey.geoService ? i18n.t(HAS_LABELS[survey.geoService]) : '',
        describeInstalled(survey.capsEngine),
        survey.predictionLevel,
        survey.orgUnits,
        survey.mainUser,
        submission.receivedAt.slice(0, 10),
    ]);
};

const csvCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const toCsv = (rows: string[][]) =>
    [COLUMNS.map(column => i18n.t(column)), ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
