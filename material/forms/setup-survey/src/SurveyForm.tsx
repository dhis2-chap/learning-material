import { i18n, participantId, QUIZ_API, useExporting } from '@learning-material/deck';
import { useEffect, useState, type ReactNode } from 'react';
import { emptyInstance, emptySurvey, FORM, HAS_LABELS, missing, readSurvey, USE_LABELS, type Has, type Installed, type Instance, type Survey, type Use } from './survey';
import './survey.css';

// The setup survey: a few questions about the person, a card for each DHIS2 instance, and the Chap and climate
// services. What is typed is kept in this browser until it is sent, so a closed tab loses nothing.

const SCREENSHOTS = import.meta.glob<string>('./screenshots/*.png', { eager: true, query: '?url', import: 'default' });
const shot = (name: string) => SCREENSHOTS[`./screenshots/${name}.png`];
const DRAFT_KEY = `chap-learning:form:${FORM}`;

const loadDraft = (): Survey => {
    try {
        const saved = window.localStorage.getItem(DRAFT_KEY);
        return saved ? readSurvey(JSON.parse(saved)) : emptySurvey();
    } catch {
        return emptySurvey();
    }
};
const saveDraft = (survey: Survey) => {
    try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(survey));
    } catch {
        // Private windows may refuse storage; the form still sends.
    }
};

type HelpTopic = 'dhis2' | 'app' | 'chap' | 'geo' | 'caps' | 'level';

const Shot = ({ name, caption, narrow }: { name: string; caption: string; narrow?: boolean }) => {
    const src = shot(name);
    if (!src) return null;
    return (
        <figure className={narrow ? 'survey-shot survey-shot-narrow' : 'survey-shot'}>
            <a href={src} target="_blank" rel="noreferrer" title={i18n.t('Open full size')}>
                <img src={src} alt={caption} />
            </a>
            <figcaption>{caption}</figcaption>
        </figure>
    );
};

const HELP: Record<HelpTopic, () => ReactNode> = {
    dhis2: () => (
        <>
            <p>{i18n.t('Open any app in this DHIS2 and click your initials in the top right corner. The DHIS2 version is at the bottom of the menu.')}</p>
            <Shot narrow name="versions-menu" caption={i18n.t('The menu under your initials, here in the Modeling App: DHIS2 2.42.7.1 and Modeling App 7.7.0.')} />
        </>
    ),
    app: () => (
        <>
            <p>{i18n.t('Open the app and click your initials in the top right corner. The app version is at the bottom of the menu, under the DHIS2 version.')}</p>
            <Shot narrow name="versions-menu" caption={i18n.t('The menu under your initials in the Modeling App.')} />
            <p>{i18n.t('Or open App Management and choose Custom apps: every app you installed is listed with its version.')}</p>
            <Shot name="app-management" caption={i18n.t('App Management, Custom apps.')} />
        </>
    ),
    chap: () => (
        <>
            <p>{i18n.t('Open the Modeling App, choose Settings at the bottom of the menu on the left, then General. The version is under Server information, next to Chap Version.')}</p>
            <Shot name="chap-version" caption={i18n.t('Modeling App, Settings, General.')} />
        </>
    ),
    geo: () => (
        <p>{i18n.t('If you have the CAPS app, open it and choose About. Under Connected systems, the Open Climate Service card (the old name of the Open Geo Service) says whether it is connected. If not, ask the person who set up your servers, or choose "Don\'t know".')}</p>
    ),
    caps: () => (
        <p>{i18n.t('Open the CAPS app in DHIS2 and choose About. Under Connected systems, the CAPS API card shows the version of the CAPS engine. If you do not have the CAPS app, ask the person who set up your servers, or choose "Don\'t know".')}</p>
    ),
    level: () => (
        <p>{i18n.t('The level you want forecasts for, such as district. In the Maintenance app, Organisation unit level lists the levels of your hierarchy. A rough number of org units is fine.')}</p>
    ),
};

/** "Where do I find this?" under a question: opens the steps and screenshots in place. */
const Help = ({ topic }: { topic: HelpTopic }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="survey-help">
            <button type="button" className="survey-help-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? i18n.t('Hide help') : i18n.t('Where do I find this?')}
            </button>
            {open && <div className="survey-help-body">{HELP[topic]()}</div>}
        </div>
    );
};

/** A row of buttons for one choice. */
const Choice = <T extends string>({ value, options, onChange, label }: {
    value: T;
    options: Record<Exclude<T, ''>, string>;
    onChange: (value: T) => void;
    label: string;
}) => (
    <div className="chips" role="radiogroup" aria-label={label}>
        {(Object.keys(options) as Exclude<T, ''>[]).map(key => (
            <button
                key={key}
                type="button"
                role="radio"
                aria-checked={value === key}
                className={value === key ? 'chip chip-on' : 'chip'}
                onClick={() => onChange(value === key ? ('' as T) : key)}
            >
                {i18n.t(options[key])}
            </button>
        ))}
    </div>
);

const Text = ({ label, value, onChange, placeholder, required, topic, multiline }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    required?: boolean;
    topic?: HelpTopic;
    multiline?: boolean;
}) => (
    <div className="field survey-field">
        <label className="survey-label">
            <span className="field-label">
                {label}
                {required ? <span className="survey-required"> {i18n.t('(required)')}</span> : null}
            </span>
            {multiline
                ? <textarea rows={3} value={value} placeholder={placeholder} onChange={event => onChange(event.target.value)} />
                : <input type="text" value={value} placeholder={placeholder} required={required} onChange={event => onChange(event.target.value)} />}
        </label>
        {topic && <Help topic={topic} />}
    </div>
);

/** "Do you have it?" and, when yes, its version. */
const InstalledField = ({ label, value, onChange, topic, example, alwaysHelp }: {
    label: string;
    value: Installed;
    onChange: (value: Installed) => void;
    topic: HelpTopic;
    /** A version number such a version looks like. */
    example?: string;
    /** Show the help before Yes is picked, for software where finding out whether you have it is the question. */
    alwaysHelp?: boolean;
}) => (
    <div className="field survey-field">
        <span className="field-label">{label}</span>
        <div className="survey-installed">
            <Choice<Has> label={label} value={value.has} options={HAS_LABELS} onChange={has => onChange({ ...value, has })} />
            {value.has === 'yes' && (
                <input
                    type="text"
                    className="survey-version"
                    aria-label={i18n.t('Version of {{name}}', { name: label })}
                    placeholder={example ? i18n.t('Version, e.g. {{example}}', { example }) : i18n.t('Version')}
                    value={value.version}
                    onChange={event => onChange({ ...value, version: event.target.value })}
                />
            )}
        </div>
        {(alwaysHelp || value.has === 'yes') && <Help topic={topic} />}
    </div>
);

const InstanceCard = ({ index, instance, onChange, onRemove }: {
    index: number;
    instance: Instance;
    onChange: (instance: Instance) => void;
    onRemove?: () => void;
}) => {
    const set = <K extends keyof Instance>(key: K) => (value: Instance[K]) => onChange({ ...instance, [key]: value });
    return (
        <section className="survey-card">
            <header>
                <h3>{i18n.t('DHIS2 instance {{number}}', { number: index + 1 })}</h3>
                {onRemove && <button type="button" className="button" onClick={onRemove}>{i18n.t('Remove')}</button>}
            </header>
            <Text label={i18n.t('Name or address')} value={instance.name} onChange={set('name')} placeholder={i18n.t('e.g. National HMIS, or hmis.health.gov')} />
            <div className="field survey-field">
                <span className="field-label">{i18n.t('Used for')}</span>
                <Choice<Use> label={i18n.t('Used for')} value={instance.use} options={USE_LABELS} onChange={set('use')} />
            </div>
            <Text label={i18n.t('DHIS2 version')} value={instance.dhis2Version} onChange={set('dhis2Version')} placeholder={i18n.t('e.g. 2.41.3')} topic="dhis2" />
            <InstalledField label={i18n.t('Modeling App')} value={instance.modelingApp} onChange={set('modelingApp')} topic="app" example="7.7.0" />
            <InstalledField label={i18n.t('CAPS app')} value={instance.capsApp} onChange={set('capsApp')} topic="app" />
            <InstalledField label={i18n.t('Climate App')} value={instance.climateApp} onChange={set('climateApp')} topic="app" />
            <Text label={i18n.t('Anything else about this instance')} value={instance.notes} onChange={set('notes')} multiline />
        </section>
    );
};

type Status = { state: 'editing' } | { state: 'sending' } | { state: 'sent' } | { state: 'error'; message: string };

export const SurveyForm = () => {
    const exporting = useExporting();
    const [survey, setSurvey] = useState<Survey>(() => (exporting ? emptySurvey() : loadDraft()));
    const [status, setStatus] = useState<Status>({ state: 'editing' });
    useEffect(() => {
        if (!exporting) saveDraft(survey);
    }, [survey, exporting]);

    const set = <K extends keyof Survey>(key: K) => (value: Survey[K]) => setSurvey(current => ({ ...current, [key]: value }));
    const setInstance = (index: number) => (instance: Instance) =>
        setSurvey(current => ({ ...current, instances: current.instances.map((item, at) => (at === index ? instance : item)) }));
    const removeInstance = (index: number) => () =>
        setSurvey(current => ({ ...current, instances: current.instances.filter((_, at) => at !== index) }));

    const send = async () => {
        const problem = missing(survey);
        if (problem) return setStatus({ state: 'error', message: problem });
        setStatus({ state: 'sending' });
        try {
            const response = await fetch(`${QUIZ_API}/forms`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ form: FORM, participant: participantId(), answers: survey }),
            });
            if (!response.ok) throw new Error(String(response.status));
            setStatus({ state: 'sent' });
        } catch {
            setStatus({
                state: 'error',
                message: i18n.t('Your answers could not be sent. They are kept in this browser: try again in a moment, or copy them and email them to the Chap team.'),
            });
        }
    };

    if (status.state === 'sent') {
        return (
            <div className="survey-done">
                <h3>{i18n.t('Thank you, your answers are sent')}</h3>
                <p>{i18n.t('The Chap team will read them and come back to you if anything is unclear.')}</p>
                <button type="button" className="button" onClick={() => setStatus({ state: 'editing' })}>{i18n.t('Change your answers')}</button>
            </div>
        );
    }

    return (
        <form className="survey" onSubmit={event => { event.preventDefault(); void send(); }}>
            <section className="survey-section">
                <h2>{i18n.t('About you')}</h2>
                <div className="survey-card">
                    <Text label={i18n.t('Country or organisation')} value={survey.country} onChange={set('country')} required />
                    <Text
                        label={i18n.t('Who is the main user, and what is their background?')}
                        value={survey.mainUser}
                        onChange={set('mainUser')}
                        placeholder={i18n.t('e.g. an epidemiologist in the surveillance unit')}
                        multiline
                    />
                </div>
            </section>

            <section className="survey-section">
                <h2>{i18n.t('Your DHIS2 instances')}</h2>
                <p className="muted">{i18n.t('One card for each DHIS2 instance you use for health or climate data.')}</p>
                {survey.instances.map((instance, index) => (
                    <InstanceCard
                        key={index}
                        index={index}
                        instance={instance}
                        onChange={setInstance(index)}
                        onRemove={survey.instances.length > 1 ? removeInstance(index) : undefined}
                    />
                ))}
                <button type="button" className="button survey-add" onClick={() => set('instances')([...survey.instances, emptyInstance()])}>
                    {i18n.t('+ Add another DHIS2 instance')}
                </button>
            </section>

            <section className="survey-section">
                <h2>{i18n.t('Chap and climate services')}</h2>
                <p className="muted">{i18n.t('These run on servers, outside DHIS2.')}</p>
                <div className="survey-card">
                    <InstalledField label={i18n.t('Chap Core')} value={survey.chapCore} onChange={set('chapCore')} topic="chap" example="2.9.0" alwaysHelp />
                    <div className="field survey-field">
                        <span className="field-label">{i18n.t('Is the Open Geo Service up and running?')}</span>
                        <Choice<Has> label={i18n.t('Open Geo Service')} value={survey.geoService} options={HAS_LABELS} onChange={set('geoService')} />
                        <Help topic="geo" />
                    </div>
                    <InstalledField label={i18n.t('CAPS engine')} value={survey.capsEngine} onChange={set('capsEngine')} topic="caps" example="3.0.0" alwaysHelp />
                </div>
            </section>

            <section className="survey-section">
                <h2>{i18n.t('Predictions')}</h2>
                <div className="survey-card survey-pair">
                    <Text
                        label={i18n.t('Which org unit level do you run predictions at?')}
                        value={survey.predictionLevel}
                        onChange={set('predictionLevel')}
                        placeholder={i18n.t('e.g. District (level 3)')}
                        topic="level"
                    />
                    <Text label={i18n.t('How many org units at that level?')} value={survey.orgUnits} onChange={set('orgUnits')} placeholder={i18n.t('e.g. 140')} />
                </div>
            </section>

            <div className="survey-send">
                <button type="submit" className="button button-primary" disabled={status.state === 'sending' || exporting}>
                    {status.state === 'sending' ? i18n.t('Sending…') : i18n.t('Send to the Chap team')}
                </button>
                {status.state === 'error' && (
                    <>
                        <p className="survey-error" role="alert">{status.message}</p>
                        {!missing(survey) && (
                            <button type="button" className="button" onClick={() => void navigator.clipboard?.writeText(JSON.stringify(survey, null, 2))}>
                                {i18n.t('Copy my answers')}
                            </button>
                        )}
                    </>
                )}
            </div>
        </form>
    );
};
