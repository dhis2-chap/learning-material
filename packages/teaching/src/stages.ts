/**
 * The stages of a model in Chap, with the team's terminology: a modeling package (Chap's screens still say
 * "model template") becomes a configured model once every choice is made, a trained model after training, and
 * then gives a forecast. Three example packages show how different the middle two stages can look.
 */
import { configuredModelName, type Template } from './templates';
import { N_ } from '@learning-material/deck/i18n';

/**
 * What the stage texts are translated with: the view passes the deck's `i18n`. Without it they stay English, with the
 * values filled in, so this module and its tests do not load the deck.
 */
export interface Translator {
    t: (text: string, values?: Record<string, string | number>) => string;
}

const ENGLISH: Translator = {
    t: (text, values = {}) => text.replace(/\{\{(\w+)\}\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole)),
};

export type StageKey = 'package' | 'configured' | 'trained' | 'forecast';

export interface Stage {
    key: StageKey;
    title: string;
    /** One plain-English line that holds for every package. */
    line: string;
}

export const STAGES: Stage[] = [
    { key: 'package', title: N_('Modeling package'), line: N_('The model’s code, with choices still open.') },
    { key: 'configured', title: N_('Configured model'), line: N_('Every choice made. This is what Chap trains, and what a score belongs to.') },
    { key: 'trained', title: N_('Trained model'), line: N_('The configured model after learning from past data. This is what makes the forecast.') },
    { key: 'forecast', title: N_('Forecast'), line: N_('Many samples, shown as a band. Not one number.') },
];

/** Who did the work at a stage. The view shows it as a small badge. */
export type StageMode = 'you' | 'automatic' | 'chap' | 'before';

export const MODE_LABELS: Record<StageMode, string> = {
    you: N_('You choose'),
    automatic: N_('Automatic'),
    chap: N_('Chap does it'),
    before: N_('Done before you got it'),
};

export interface StageFill {
    mode: StageMode;
    /** The concrete thing at this stage, e.g. a configured model's name. Monospace when `code` is set. */
    headline: string;
    code?: boolean;
    detail: string;
    chips?: string[];
    /** A small aside, e.g. that some packages train inside the predict step. */
    aside?: string;
}

export type ExampleId = 'regression' | 'baseline' | 'mechanistic';

export interface Example {
    id: ExampleId;
    label: string;
    packageName: string;
    summary: string;
}

export const EXAMPLES: Example[] = [
    {
        id: 'regression',
        label: N_('Flexible regression'),
        packageName: 'ewars_template',
        summary: N_('A statistical model that can use climate data. You pick which data and how it is fitted.'),
    },
    {
        id: 'baseline',
        label: N_('Seasonal median baseline'),
        packageName: 'seasonal_median',
        summary: N_('A simple rule: each month gets the middle value of the same month in earlier years.'),
    },
    {
        id: 'mechanistic',
        label: N_('Transmission model'),
        packageName: 'transmission_model',
        summary: N_('Equations for how infection moves between people and mosquitoes, set up by its developers.'),
    },
];

export const exampleById = (id: ExampleId): Example => EXAMPLES.find(example => example.id === id) ?? EXAMPLES[0];

export const TRAINING_YEARS = '2020–2024';
export const FORECAST_YEAR = '2025';

/* The flexible regression package: its open choices, and how a set of choices becomes a configured model. */

export const REGRESSION_COVARIATES = [
    { key: 'rainfall', label: N_('Rainfall'), short: 'rain' },
    { key: 'mean_temperature', label: N_('Temperature'), short: 'temp' },
    { key: 'relative_humidity', label: N_('Humidity'), short: 'humidity' },
] as const;

export type CovariateKey = (typeof REGRESSION_COVARIATES)[number]['key'];

/**
 * `ewars_template`'s own user options (its MLproject): `n_lags`, how many months back each climate variable is
 * looked at; `precision`, the prior on the climate effects, which pulls them towards zero (higher pulls harder);
 * `region_seasonal`, a season shape of its own for every district.
 */
export const LAG_CHOICES = [1, 2, 3, 6] as const;
export const PRECISION_CHOICES: { value: number; help: string }[] = [
    { value: 0.01, help: N_('climate effects barely held back') },
    { value: 1, help: N_('climate effects held back a little') },
    { value: 10, help: N_('climate effects held back strongly') },
];

export interface RegressionChoices {
    covariates: CovariateKey[];
    nLags: number;
    precision: number;
    regionSeasonal: boolean;
}

/** As in chap-core's default configuration of `ewars_template` (`config/configured_models/default.yaml`). */
export const DEFAULT_REGRESSION_CHOICES: RegressionChoices = {
    covariates: ['rainfall', 'mean_temperature'],
    nLags: 3,
    precision: 1,
    regionSeasonal: false,
};

const REGRESSION_TEMPLATE: Template = {
    name: 'ewars_template',
    displayName: 'EWARS',
    summary: EXAMPLES[0].summary,
    options: [],
    covariates: REGRESSION_COVARIATES.map(covariate => ({
        key: covariate.key,
        label: covariate.label,
        default: DEFAULT_REGRESSION_CHOICES.covariates.includes(covariate.key),
    })),
};

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(item => b.includes(item));

/** `default` when the choices are the package's defaults; otherwise a short name made from the choices. */
export const regressionConfigurationName = (choices: RegressionChoices): string => {
    const defaults = DEFAULT_REGRESSION_CHOICES;
    const sameData = sameSet(choices.covariates, defaults.covariates);
    const parts: string[] = [];
    if (!sameData) {
        const chosen = REGRESSION_COVARIATES.filter(covariate => choices.covariates.includes(covariate.key)).map(covariate => covariate.short);
        parts.push(chosen.length === 0 ? 'no_climate' : chosen.length === 1 ? `${chosen[0]}_only` : chosen.join('_'));
    }
    if (choices.nLags !== defaults.nLags) parts.push(`lag${choices.nLags}`);
    if (choices.precision !== defaults.precision) parts.push(`precision${choices.precision}`);
    if (choices.regionSeasonal !== defaults.regionSeasonal) parts.push('district_seasons');
    return parts.length === 0 ? 'default' : parts.join('_');
};

/** The configured model as chap-core would store it. */
export const regressionConfiguredModel = (choices: RegressionChoices) => ({
    name: configuredModelName(REGRESSION_TEMPLATE, regressionConfigurationName(choices)),
    model_template: REGRESSION_TEMPLATE.name,
    user_option_values: { n_lags: choices.nLags, precision: choices.precision, region_seasonal: choices.regionSeasonal },
    additional_continuous_covariates: REGRESSION_COVARIATES.filter(covariate => choices.covariates.includes(covariate.key)).map(
        covariate => covariate.key,
    ),
});

export const monthsBack = (nLags: number, i18n: Translator = ENGLISH) =>
    (nLags === 1 ? i18n.t('1 month back') : i18n.t('up to {{months}} months back', { months: nLags }));

/** The chosen covariates' labels, translated. */
const covariateLabels = (choices: RegressionChoices, i18n: Translator) =>
    REGRESSION_COVARIATES.filter(covariate => choices.covariates.includes(covariate.key)).map(covariate => i18n.t(covariate.label));

const list = (items: string[], i18n: Translator) =>
    (items.length <= 1 ? items.join('') : i18n.t('{{items}} and {{last}}', { items: items.slice(0, -1).join(', '), last: items[items.length - 1] }));

const regressionStages = (choices: RegressionChoices, i18n: Translator): Record<StageKey, StageFill> => {
    const labels = covariateLabels(choices, i18n);
    const lower = labels.map(label => label.toLowerCase());
    const precision = PRECISION_CHOICES.find(item => item.value === choices.precision);
    const configured = regressionConfiguredModel(choices);
    const climate = labels.length > 0;
    const uses = !climate
        ? i18n.t('Uses no climate data, only past cases.')
        : choices.nLags === 1
            ? i18n.t('Uses {{climateData}}, 1 month back.', { climateData: list(lower, i18n) })
            : i18n.t('Uses {{climateData}}, up to {{months}} months back.', { climateData: list(lower, i18n), months: choices.nLags });
    return {
        package: {
            mode: 'you',
            headline: 'ewars_template',
            code: true,
            detail: i18n.t('Open choices: which climate data, how many months back, how hard to hold effects back, and one season or one per district.'),
        },
        configured: {
            mode: 'you',
            headline: configured.name,
            code: true,
            detail: [
                uses,
                climate && precision ? i18n.t('Precision {{precision}}: {{effect}}.', { precision: choices.precision, effect: i18n.t(precision.help) }) : '',
                choices.regionSeasonal ? i18n.t('Each district gets its own season.') : i18n.t('One season shape for all districts.'),
            ].filter(Boolean).join(' '),
            chips: [
                ...labels,
                ...(climate ? [i18n.t('{{months}} mo. back', { months: choices.nLags }), i18n.t('Precision {{precision}}', { precision: choices.precision })] : []),
                choices.regionSeasonal ? i18n.t('Season per district') : i18n.t('Shared season'),
            ],
            aside: configured.name === 'ewars_template' ? i18n.t('The default choices keep the package name.') : undefined,
        },
        trained: {
            mode: 'chap',
            headline: i18n.t('Fitted on {{years}}', { years: TRAINING_YEARS }),
            detail: climate
                ? i18n.t('Learned how cases follow {{climateData}} in the months before, and the usual season.', { climateData: list(lower, i18n) })
                : i18n.t('Learned the usual season, and how cases in one month follow the months before.'),
        },
        forecast: {
            mode: 'chap',
            headline: i18n.t('{{year}}: a band for each month', { year: FORECAST_YEAR }),
            detail: i18n.t('Chap draws many samples from the fitted model. Their spread is the band.'),
        },
    };
};

const baselineStages = (i18n: Translator): Record<StageKey, StageFill> => ({
    package: {
        mode: 'automatic',
        headline: 'seasonal_median',
        code: true,
        detail: i18n.t('Nothing to choose. One rule, no climate data.'),
        chips: [i18n.t('No open choices')],
    },
    configured: {
        mode: 'automatic',
        headline: 'seasonal_median',
        code: true,
        detail: i18n.t('Only one configuration exists, so Chap makes it for you. You never see this step.'),
    },
    trained: {
        mode: 'chap',
        headline: i18n.t('Remembers {{years}}', { years: TRAINING_YEARS }),
        detail: i18n.t('Training is just storing the history: the middle value of each month across past years.'),
    },
    forecast: {
        mode: 'chap',
        headline: i18n.t('{{year}}: the same months of past years', { year: FORECAST_YEAR }),
        detail: i18n.t('The band comes from how much the same month varied between years.'),
    },
});

const mechanisticStages = (i18n: Translator): Record<StageKey, StageFill> => ({
    package: {
        mode: 'before',
        headline: 'transmission_model',
        code: true,
        detail: i18n.t('Equations with biting rate, incubation time and more. The developers set them.'),
        chips: [i18n.t('Biting rate: fixed'), i18n.t('Incubation time: fixed')],
    },
    configured: {
        mode: 'before',
        headline: 'transmission_model',
        code: true,
        detail: i18n.t('Every choice was made by the developers. You get it ready to use.'),
    },
    trained: {
        mode: 'before',
        headline: i18n.t('Calibrated earlier, outside Chap'),
        detail: i18n.t('The developers tuned it on data from elsewhere. Chap does not run a training step.'),
        aside: i18n.t('Some packages do the fitting inside the predict step instead, each time you ask for a forecast.'),
    },
    forecast: {
        mode: 'chap',
        headline: i18n.t('{{year}}: the equations run forward', { year: FORECAST_YEAR }),
        detail: i18n.t('Many runs with slightly different starting points. Their spread is the band.'),
    },
});

/**
 * What each stage shows for an example, in the language of `i18n` (English without it). `choices` only matters for
 * the flexible regression package.
 */
export const stageFills = (
    example: ExampleId, choices: RegressionChoices = DEFAULT_REGRESSION_CHOICES, i18n: Translator = ENGLISH,
): Record<StageKey, StageFill> => {
    if (example === 'regression') return regressionStages(choices, i18n);
    if (example === 'baseline') return baselineStages(i18n);
    return mechanisticStages(i18n);
};
