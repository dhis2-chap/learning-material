import './teaching.css';
import { useState } from 'react';
import { TEMPLATES, defaultConfiguration, toConfiguredModel, type Configuration, type Template } from './templates';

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

    return (
        <div className="playground">
            <div className="panel">
                <h3>1. Pick a template</h3>
                <div className="chips" role="radiogroup" aria-label="Template">
                    {TEMPLATES.map(item => (
                        <button
                            key={item.name}
                            type="button"
                            role="radio"
                            aria-checked={item.name === template.name}
                            className={item.name === template.name ? 'chip chip-on' : 'chip'}
                            onClick={() => pick(item)}
                        >
                            {item.displayName}
                        </button>
                    ))}
                </div>
                <p className="muted">{template.summary}</p>

                <h3>2. Fill in the blanks</h3>
                {template.options.length === 0 && template.covariates.length === 0 && (
                    <p className="muted">Nothing to fill in. This template gives exactly one configured model.</p>
                )}
                {template.options.map(option => (
                    <label key={option.key} className="field">
                        <span className="field-label">
                            {option.label}: <strong>{configuration.userOptionValues[option.key]}</strong>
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
                        <span className="field-help">{option.help}</span>
                    </label>
                ))}
                {template.covariates.length > 0 && (
                    <fieldset className="field">
                        <legend className="field-label">Climate data to use</legend>
                        {template.covariates.map(covariate => (
                            <label key={covariate.key} className="check">
                                <input
                                    type="checkbox"
                                    checked={configuration.covariates.includes(covariate.key)}
                                    onChange={() => toggle(covariate.key)}
                                />
                                {covariate.label}
                            </label>
                        ))}
                    </fieldset>
                )}
                {(template.options.length > 0 || template.covariates.length > 0) && (
                    <label className="field">
                        <span className="field-label">Give this setup a name</span>
                        <input
                            type="text"
                            value={configuration.configurationName}
                            onChange={event => setConfiguration(current => ({ ...current, configurationName: event.target.value }))}
                        />
                    </label>
                )}
            </div>

            <div className="panel panel-result">
                <h3>3. Your configured model</h3>
                <p className="configured-name">{configured.name}</p>
                <p>
                    Made from the <strong>{template.displayName}</strong> template
                    {configured.additional_continuous_covariates.length > 0
                        ? `, using ${configured.additional_continuous_covariates.join(' and ').replace(/_/g, ' ')}`
                        : ', without climate data'}
                    {template.options.length > 0 && `, looking ${configuration.userOptionValues.n_lags} months back`}.
                    This is what you can train, test and use to forecast.
                </p>
                <pre className="code" aria-label="Configured model as stored by Chap">{JSON.stringify(configured, null, 2)}</pre>
                <button type="button" className="button button-primary" disabled={isSaved} onClick={() => setSaved(items => [...items, configured])}>
                    {isSaved ? 'Already in your list: change the name to add another' : 'Add to my configured models'}
                </button>
                {saved.length > 0 && (
                    <div className="saved">
                        <h4>
                            {saved.length} configured {saved.length === 1 ? 'model' : 'models'} from{' '}
                            {new Set(saved.map(item => item.model_template)).size} {new Set(saved.map(item => item.model_template)).size === 1 ? 'template' : 'templates'}
                        </h4>
                        <ul>
                            {saved.map(item => (
                                <li key={item.name}>
                                    <code>{item.name}</code>
                                    <span className="muted">
                                        {item.additional_continuous_covariates.join(', ').replace(/_/g, ' ') || 'no climate data'}
                                        {item.user_option_values.n_lags !== undefined && ` · ${item.user_option_values.n_lags} months back`}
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
