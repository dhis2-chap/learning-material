import './model-stages.css';
import { Fragment, useState } from 'react';
import { i18n, rich } from '@learning-material/deck';
import {
    DEFAULT_REGRESSION_CHOICES,
    EXAMPLES,
    LAG_CHOICES,
    MODE_LABELS,
    PRECISION_CHOICES,
    REGRESSION_COVARIATES,
    STAGES,
    exampleById,
    stageFills,
    type CovariateKey,
    type ExampleId,
    type RegressionChoices,
    type StageFill,
} from './stages';

export * from './stages';

/**
 * The four stages of a model in Chap as a flow, filled in with one of three example packages. On the flexible
 * regression package the open choices can be clicked, and the configured model's name follows.
 */
export const ModelStages = ({ initialExample = 'regression' }: { initialExample?: ExampleId }) => {
    const [exampleId, setExampleId] = useState<ExampleId>(initialExample);
    const [choices, setChoices] = useState<RegressionChoices>(DEFAULT_REGRESSION_CHOICES);
    const example = exampleById(exampleId);
    const fills = stageFills(exampleId, choices, { t: (text, values) => i18n.t(text, values) });

    const toggleCovariate = (key: CovariateKey) =>
        setChoices(current => ({
            ...current,
            covariates: current.covariates.includes(key) ? current.covariates.filter(item => item !== key) : [...current.covariates, key],
        }));

    return (
        <div className="model-stages">
            <div className="toolbar">
                <div className="chips" role="radiogroup" aria-label={i18n.t('Example package')}>
                    {EXAMPLES.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={item.id === exampleId}
                            className={item.id === exampleId ? 'chip chip-on' : 'chip'}
                            onClick={() => setExampleId(item.id)}
                        >
                            {i18n.t(item.label)}
                        </button>
                    ))}
                </div>
                <p className="muted model-stages-summary">{i18n.t(example.summary)}</p>
            </div>

            <div className="flow flow-4">
                {STAGES.map((stage, index) => (
                    <Fragment key={stage.key}>
                        {index > 0 && (
                            <span className="flow-arrow" aria-hidden="true">
                                →
                            </span>
                        )}
                        <div className={`flow-step stage-card stage-${stage.key}`}>
                            <div className="stage-head">
                                <p className="eyebrow">{i18n.t(stage.title)}</p>
                                <span className={`stage-mode stage-mode-${fills[stage.key].mode}`}>{i18n.t(MODE_LABELS[fills[stage.key].mode])}</span>
                            </div>
                            <p className="stage-line">{i18n.t(stage.line)}</p>
                            {exampleId === 'regression' && stage.key === 'package' ? (
                                <OpenChoices choices={choices} onCovariate={toggleCovariate} onChange={change => setChoices(current => ({ ...current, ...change }))} />
                            ) : (
                                <Fill fill={fills[stage.key]} />
                            )}
                        </div>
                    </Fragment>
                ))}
            </div>

            <p className="muted model-stages-note">
                {rich(i18n.t('Chap’s screens still say <em>model template</em> for a modeling package.'))}
            </p>
        </div>
    );
};

const Fill = ({ fill }: { fill: StageFill }) => (
    <>
        <p className="stage-headline">{fill.code ? <code>{fill.headline}</code> : fill.headline}</p>
        <p className="stage-detail">{fill.detail}</p>
        {fill.chips && fill.chips.length > 0 && (
            <div className="stage-chips">
                {fill.chips.map(chip => (
                    <span key={chip} className="stage-chip">
                        {chip}
                    </span>
                ))}
            </div>
        )}
        {fill.aside && <p className="stage-aside">{fill.aside}</p>}
    </>
);

/** A row of mutually exclusive options, e.g. how many months back. */
const Segmented = <T extends number,>({ label, values, value, format, onPick }: {
    label: string; values: readonly T[]; value: T; format: (value: T) => string; onPick: (value: T) => void;
}) => (
    <div className="stage-option">
        <span className="stage-option-label">{label}</span>
        <div className="segmented stage-segmented" role="radiogroup" aria-label={label}>
            {values.map(item => (
                <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={value === item}
                    className={value === item ? 'segment segment-on' : 'segment'}
                    onClick={() => onPick(item)}
                >
                    {format(item)}
                </button>
            ))}
        </div>
    </div>
);

/** `ewars_template`'s open choices, as clickable chips: its covariates and its three user options. */
const OpenChoices = ({
    choices,
    onCovariate,
    onChange,
}: {
    choices: RegressionChoices;
    onCovariate: (key: CovariateKey) => void;
    onChange: (change: Partial<RegressionChoices>) => void;
}) => (
    <>
        <p className="stage-headline">
            <code>{'ewars_template'}</code>
        </p>
        <p className="stage-detail">{i18n.t('Open choices. Click to decide:')}</p>
        <div className="stage-chips" role="group" aria-label={i18n.t('Climate data to use')}>
            {REGRESSION_COVARIATES.map(covariate => (
                <button
                    key={covariate.key}
                    type="button"
                    aria-pressed={choices.covariates.includes(covariate.key)}
                    className={choices.covariates.includes(covariate.key) ? 'chip chip-on stage-choice' : 'chip stage-choice'}
                    onClick={() => onCovariate(covariate.key)}
                >
                    {i18n.t(covariate.label)}
                </button>
            ))}
        </div>
        <Segmented label={i18n.t('Months back (n_lags)')} values={LAG_CHOICES} value={choices.nLags as (typeof LAG_CHOICES)[number]} format={String} onPick={nLags => onChange({ nLags })} />
        <Segmented
            label={i18n.t('Precision')}
            values={PRECISION_CHOICES.map(item => item.value)}
            value={choices.precision}
            format={String}
            onPick={precision => onChange({ precision })}
        />
        <div className="stage-chips">
            <button
                type="button"
                aria-pressed={choices.regionSeasonal}
                className={choices.regionSeasonal ? 'chip chip-on stage-choice' : 'chip stage-choice'}
                onClick={() => onChange({ regionSeasonal: !choices.regionSeasonal })}
            >
                {i18n.t('Season per district')}
            </button>
        </div>
    </>
);
