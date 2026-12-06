import './teaching.css';
import { useState } from 'react';
import { i18n, rich } from '@learning-material/deck';
import { TEMPLATES, defaultConfiguration, toConfiguredModel, type Configuration, type Template } from './templates';

/** "a and b and c", translated. */
const joined = (items: string[]) => items.reduce((text, item) => i18n.t('{{items}} and {{last}}', { items: text, last: item }));

/** Pick a template, fill in its blanks, and see the configured model chap-core would store. */
export const TemplatePlayground = () => {
    const [template, setTemplate] = useState<Template>(TEMPLATES[0]);
    const [configuration, setConfiguration] = useState<Configuration>(() => defaultConfiguration(TEMPLATES[0]));
    const configured = toConfiguredModel(template, configuration);
    const [saved, setSaved] = useState<ReturnType<typeof toConfiguredModel>[]>([]);
    const isSaved = saved.some(item => item.name === configured.name);

    const pick = (next: Template) => {
        setTemplate(next);
        setConfiguration(defaultConfiguration(next));
    };

    const toggle = (key: string) =>
        setConfiguration(current => ({
            ...current,
            covariates: current.covariates.includes(key)
                ? current.covariates.filter(item => item !== key)
                : [...current.covariates, key],
        }));

    const values = {
        template: i18n.t(template.displayName),
        climateData: configured.additional_continuous_covariates.length > 0 ? joined(configured.additional_continuous_covariates).replace(/_/g, ' ') : '',
        months: configuration.userOptionValues.n_lags,
    };
    const made = configured.additional_continuous_covariates.length > 0
        ? template.options.length > 0
            ? i18n.t('Made from the <strong>{{template}}</strong> template, using {{climateData}}, looking {{months}} months back. This is what you can train, test and use to forecast.', values)
            : i18n.t('Made from the <strong>{{template}}</strong> template, using {{climateData}}. This is what you can train, test and use to forecast.', values)
        : template.options.length > 0
            ? i18n.t('Made from the <strong>{{template}}</strong> template, without climate data, looking {{months}} months back. This is what you can train, test and use to forecast.', values)
            : i18n.t('Made from the <strong>{{template}}</strong> template, without climate data. This is what you can train, test and use to forecast.', values);
    const templateCount = new Set(saved.map(item => item.model_template)).size;

    return (
        <div className="playground">
            <div className="panel">
                <h3>{i18n.t('1. Pick a template')}</h3>
                <div className="chips" role="radiogroup" aria-label={i18n.t('Template')}>
                    {TEMPLATES.map(item => (
                        <button
                            key={item.name}
                            type="button"
                            role="radio"
                            aria-checked={item.name === template.name}
                            className={item.name === template.name ? 'chip chip-on' : 'chip'}
                            onClick={() => pick(item)}
                        >
                            {i18n.t(item.displayName)}
                        </button>
                    ))}
                </div>
                <p className="muted">{i18n.t(template.summary)}</p>

                <h3>{i18n.t('2. Fill in the blanks')}</h3>
                {template.options.length === 0 && template.covariates.length === 0 && (
                    <p className="muted">{i18n.t('Nothing to fill in. This template gives exactly one configured model.')}</p>
                )}
                {template.options.map(option => (
                    <label key={option.key} className="field">
                        <span className="field-label">
                            {rich(i18n.t('{{option}}: <strong>{{value}}</strong>', { option: i18n.t(option.label), value: configuration.userOptionValues[option.key] }))}
                        </span>
                        <input
                            type="range"
                            min={option.min}
                            max={option.max}
                            value={configuration.userOptionValues[option.key]}
                            onChange={event =>
                                setConfiguration(current => ({
                                    ...current,
                                    userOptionValues: { ...current.userOptionValues, [option.key]: Number(event.target.value) },
                                }))
                            }
                        />
                        <span className="field-help">{i18n.t(option.help)}</span>
                    </label>
                ))}
                {template.covariates.length > 0 && (
                    <fieldset className="field">
                        <legend className="field-label">{i18n.t('Climate data to use')}</legend>
                        {template.covariates.map(covariate => (
                            <label key={covariate.key} className="check">
                                <input
                                    type="checkbox"
                                    checked={configuration.covariates.includes(covariate.key)}
                                    onChange={() => toggle(covariate.key)}
                                />
                                {i18n.t(covariate.label)}
                            </label>
                        ))}
                    </fieldset>
                )}
                {(template.options.length > 0 || template.covariates.length > 0) && (
                    <label className="field">
                        <span className="field-label">{i18n.t('Give this setup a name')}</span>
                        <input
                            type="text"
                            value={configuration.configurationName}
                            onChange={event => setConfiguration(current => ({ ...current, configurationName: event.target.value }))}
                        />
                    </label>
                )}
            </div>

            <div className="panel panel-result">
                <h3>{i18n.t('3. Your configured model')}</h3>
                <p className="configured-name">{configured.name}</p>
                <p>{rich(made)}</p>
                <pre className="code" aria-label={i18n.t('Configured model as stored by Chap')}>{JSON.stringify(configured, null, 2)}</pre>
                <button type="button" className="button button-primary" disabled={isSaved} onClick={() => setSaved(items => [...items, configured])}>
                    {isSaved ? i18n.t('Already in your list: change the name to add another') : i18n.t('Add to my configured models')}
                </button>
                {saved.length > 0 && (
                    <div className="saved">
                        <h4>
                            {templateCount === 1
                                ? i18n.t('{{count}} configured models from 1 template', {
                                    count: saved.length,
                                    defaultValue: '{{count}} configured model from 1 template',
                                    defaultValue_plural: '{{count}} configured models from 1 template',
                                })
                                : i18n.t('{{count}} configured models from {{templates}} templates', {
                                    count: saved.length,
                                    templates: templateCount,
                                    defaultValue: '{{count}} configured model from {{templates}} templates',
                                    defaultValue_plural: '{{count}} configured models from {{templates}} templates',
                                })}
                        </h4>
                        <ul>
                            {saved.map(item => (
                                <li key={item.name}>
                                    <code>{item.name}</code>
                                    <span className="muted">
                                        {item.additional_continuous_covariates.join(', ').replace(/_/g, ' ') || i18n.t('no climate data')}
                                        {item.user_option_values.n_lags !== undefined && <>{' · '}{i18n.t('{{months}} months back', { months: item.user_option_values.n_lags })}</>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};
