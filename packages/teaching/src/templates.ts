import { N_ } from '@learning-material/deck/i18n';

/**
 * Two model templates, simplified from chap-core: `ewars_template` as set up in
 * `config/configured_models/default.yaml`, and the built-in `seasonal_median` baseline, which has nothing to set.
 */

export interface NumberOption {
    key: string;
    label: string;
    help: string;
    min: number;
    max: number;
    default: number;
}

export interface Template {
    name: string;
    displayName: string;
    summary: string;
    options: NumberOption[];
    /** Extra data the configured model may use, e.g. rainfall. */
    covariates: { key: string; label: string; default: boolean }[];
}

export const TEMPLATES: Template[] = [
    {
        name: 'ewars_template',
        displayName: 'EWARS',
        summary: N_('A statistical model adapted from the WHO early warning system. It can use climate data.'),
        options: [
            {
                key: 'n_lags',
                label: N_('Months of delay'),
                help: N_('How many months back the model looks at the weather. Rain today can mean more mosquitoes in 1–3 months.'),
                min: 1,
                max: 6,
                default: 3,
            },
        ],
        covariates: [
            { key: 'rainfall', label: N_('Rainfall'), default: true },
            { key: 'mean_temperature', label: N_('Mean temperature'), default: true },
        ],
    },
    {
        name: 'seasonal_median',
        displayName: N_('Seasonal median'),
        summary: N_('A baseline that needs no settings and no climate data.'),
        options: [],
        covariates: [],
    },
];

export interface Configuration {
    configurationName: string;
    userOptionValues: Record<string, number>;
    covariates: string[];
}

export const defaultConfiguration = (template: Template): Configuration => ({
    configurationName: 'default',
    userOptionValues: Object.fromEntries(template.options.map(option => [option.key, option.default])),
    covariates: template.covariates.filter(covariate => covariate.default).map(covariate => covariate.key),
});

/** chap-core names the default configuration after its template, any other one `template:configuration`. */
export const configuredModelName = (template: Template, configurationName: string) => {
    const name = configurationName.trim() || 'default';
    return name === 'default' ? template.name : `${template.name}:${name}`;
};

/** The configured model as chap-core stores it (`ModelConfiguration`). */
export const toConfiguredModel = (template: Template, configuration: Configuration) => ({
    name: configuredModelName(template, configuration.configurationName),
    model_template: template.name,
    user_option_values: configuration.userOptionValues,
    additional_continuous_covariates: configuration.covariates,
});
