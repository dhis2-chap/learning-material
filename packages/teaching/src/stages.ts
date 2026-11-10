/**
 * The stages of a model in Chap, with the team's terminology: a modeling package (Chap's screens still say
 * "model template") becomes a configured model once every choice is made, a trained model after training, and
 * then gives a forecast. Three example packages show how different the middle two stages can look.
 */
import { configuredModelName, type Template } from './templates';

export type StageKey = 'package' | 'configured' | 'trained' | 'forecast';

export interface Stage {
    key: StageKey;
    title: string;
    /** One plain-English line that holds for every package. */
    line: string;
}

export const STAGES: Stage[] = [
    { key: 'package', title: 'Modeling package', line: 'The model’s code, with choices still open.' },
    { key: 'configured', title: 'Configured model', line: 'Every choice made. This is what Chap trains, and what a score belongs to.' },
    { key: 'trained', title: 'Trained model', line: 'The configured model after learning from past data. This is what makes the forecast.' },
    { key: 'forecast', title: 'Forecast', line: 'Many samples, shown as a band. Not one number.' },
];

/** Who did the work at a stage. The view shows it as a small badge. */
export type StageMode = 'you' | 'automatic' | 'chap' | 'before';

export const MODE_LABELS: Record<StageMode, string> = {
    you: 'You choose',
    automatic: 'Automatic',
    chap: 'Chap does it',
    before: 'Done before you got it',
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
        label: 'Flexible regression',
        packageName: 'ewars_template',
        summary: 'A statistical model that can use climate data. You pick which data and how it is fitted.',
    },
    {
        id: 'baseline',
        label: 'Seasonal median baseline',
        packageName: 'seasonal_median',
        summary: 'A simple rule: each month gets the middle value of the same month in earlier years.',
    },
    {
        id: 'mechanistic',
        label: 'Transmission model',
        packageName: 'transmission_model',
        summary: 'Equations for how infection moves between people and mosquitoes, set up by its developers.',
    },
];

export const exampleById = (id: ExampleId): Example => EXAMPLES.find(example => example.id === id) ?? EXAMPLES[0];

export const TRAINING_YEARS = '2020–2024';
export const FORECAST_YEAR = '2025';

/* The flexible regression package: its open choices, and how a set of choices becomes a configured model. */

export const REGRESSION_COVARIATES = [
    { key: 'rainfall', label: 'Rainfall', short: 'rain' },
    { key: 'mean_temperature', label: 'Temperature', short: 'temp' },
    { key: 'relative_humidity', label: 'Humidity', short: 'humidity' },
] as const;

export type CovariateKey = (typeof REGRESSION_COVARIATES)[number]['key'];

/**
 * `ewars_template`'s own user options (its MLproject): `n_lags`, how many months back each climate variable is
 * looked at; `precision`, the prior on the climate effects, which pulls them towards zero (higher pulls harder);
 * `region_seasonal`, a season shape of its own for every district.
 */
export const LAG_CHOICES = [1, 2, 3, 6] as const;
export const PRECISION_CHOICES: { value: number; help: string }[] = [
    { value: 0.01, help: 'climate effects barely held back' },
    { value: 1, help: 'climate effects held back a little' },
    { value: 10, help: 'climate effects held back strongly' },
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

export const monthsBack = (nLags: number) => (nLags === 1 ? '1 month back' : `up to ${nLags} months back`);

const covariateLabels = (choices: RegressionChoices) =>
    REGRESSION_COVARIATES.filter(covariate => choices.covariates.includes(covariate.key)).map(covariate => covariate.label.toLowerCase());

const list = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const regressionStages = (choices: RegressionChoices): Record<StageKey, StageFill> => {
    const labels = covariateLabels(choices);
    const precision = PRECISION_CHOICES.find(item => item.value === choices.precision);
    const configured = regressionConfiguredModel(choices);
    const climate = labels.length > 0;
    return {
        package: {
            mode: 'you',
            headline: 'ewars_template',
            code: true,
            detail: 'Open choices: which climate data, how many months back, how hard to hold effects back, and one season or one per district.',
        },
        configured: {
            mode: 'you',
            headline: configured.name,
            code: true,
            detail:
                (climate ? `Uses ${list(labels)}, ${monthsBack(choices.nLags)}. ` : 'Uses no climate data, only past cases. ') +
                (climate && precision ? `Precision ${choices.precision}: ${precision.help}. ` : '') +
                (choices.regionSeasonal ? 'Each district gets its own season.' : 'One season shape for all districts.'),
            chips: [
                ...labels.map(label => label[0].toUpperCase() + label.slice(1)),
                ...(climate ? [`${choices.nLags} mo. back`, `Precision ${choices.precision}`] : []),
                choices.regionSeasonal ? 'Season per district' : 'Shared season',
            ],
            aside: configured.name === 'ewars_template' ? 'The default choices keep the package name.' : undefined,
        },
        trained: {
            mode: 'chap',
            headline: `Fitted on ${TRAINING_YEARS}`,
            detail: climate
                ? `Learned how cases follow ${list(labels)} in the months before, and the usual season.`
                : 'Learned the usual season, and how cases in one month follow the months before.',
        },
        forecast: {
            mode: 'chap',
            headline: `${FORECAST_YEAR}: a band for each month`,
            detail: 'Chap draws many samples from the fitted model. Their spread is the band.',
        },
    };
};

const baselineStages = (): Record<StageKey, StageFill> => ({
    package: {
        mode: 'automatic',
        headline: 'seasonal_median',
        code: true,
        detail: 'Nothing to choose. One rule, no climate data.',
        chips: ['No open choices'],
    },
    configured: {
        mode: 'automatic',
        headline: 'seasonal_median',
        code: true,
        detail: 'Only one configuration exists, so Chap makes it for you. You never see this step.',
    },
    trained: {
        mode: 'chap',
        headline: `Remembers ${TRAINING_YEARS}`,
        detail: 'Training is just storing the history: the middle value of each month across past years.',
    },
    forecast: {
        mode: 'chap',
        headline: `${FORECAST_YEAR}: the same months of past years`,
        detail: 'The band comes from how much the same month varied between years.',
    },
});

const mechanisticStages = (): Record<StageKey, StageFill> => ({
    package: {
        mode: 'before',
        headline: 'transmission_model',
        code: true,
        detail: 'Equations with biting rate, incubation time and more. The developers set them.',
        chips: ['Biting rate: fixed', 'Incubation time: fixed'],
    },
    configured: {
        mode: 'before',
        headline: 'transmission_model',
        code: true,
        detail: 'Every choice was made by the developers. You get it ready to use.',
    },
    trained: {
        mode: 'before',
        headline: 'Calibrated earlier, outside Chap',
        detail: 'The developers tuned it on data from elsewhere. Chap does not run a training step.',
        aside: 'Some packages do the fitting inside the predict step instead, each time you ask for a forecast.',
    },
    forecast: {
        mode: 'chap',
        headline: `${FORECAST_YEAR}: the equations run forward`,
        detail: 'Many runs with slightly different starting points. Their spread is the band.',
    },
});

/** What each stage shows for an example. `choices` only matters for the flexible regression package. */
export const stageFills = (example: ExampleId, choices: RegressionChoices = DEFAULT_REGRESSION_CHOICES): Record<StageKey, StageFill> => {
    if (example === 'regression') return regressionStages(choices);
    if (example === 'baseline') return baselineStages();
    return mechanisticStages();
};
