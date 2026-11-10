import './model-stages.css';
import { Fragment, useState } from 'react';
import {
    DEFAULT_REGRESSION_CHOICES,
    EXAMPLES,
    MODE_LABELS,
    PENALTIES,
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
    const fills = stageFills(exampleId, choices);

    const toggleCovariate = (key: CovariateKey) =>
        setChoices(current => ({
            ...current,
            covariates: current.covariates.includes(key) ? current.covariates.filter(item => item !== key) : [...current.covariates, key],
        }));

    return (
        <div className="model-stages">
            <div className="toolbar">
                <div className="chips" role="radiogroup" aria-label="Example package">
                    {EXAMPLES.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={item.id === exampleId}
                            className={item.id === exampleId ? 'chip chip-on' : 'chip'}
                            onClick={() => setExampleId(item.id)}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
                <p className="muted model-stages-summary">{example.summary}</p>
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
                                <p className="eyebrow">{stage.title}</p>
                                <span className={`stage-mode stage-mode-${fills[stage.key].mode}`}>{MODE_LABELS[fills[stage.key].mode]}</span>
                            </div>
                            <p className="stage-line">{stage.line}</p>
                            {exampleId === 'regression' && stage.key === 'package' ? (
                                <OpenChoices choices={choices} onCovariate={toggleCovariate} onPenalty={penalty => setChoices(current => ({ ...current, penalty }))} />
                            ) : (
                                <Fill fill={fills[stage.key]} />
                            )}
                        </div>
                    </Fragment>
                ))}
            </div>

            <p className="muted model-stages-note">
                Chap’s screens still say <em>model template</em> for a modeling package.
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

/** The flexible regression package's open choices, as clickable chips. */
const OpenChoices = ({
    choices,
    onCovariate,
    onPenalty,
}: {
    choices: RegressionChoices;
    onCovariate: (key: CovariateKey) => void;
    onPenalty: (penalty: RegressionChoices['penalty']) => void;
}) => (
    <>
        <p className="stage-headline">
            <code>ewars_template</code>
        </p>
        <p className="stage-detail">Open choices. Click to decide:</p>
        <div className="stage-chips" role="group" aria-label="Climate data to use">
            {REGRESSION_COVARIATES.map(covariate => (
                <button
                    key={covariate.key}
                    type="button"
                    aria-pressed={choices.covariates.includes(covariate.key)}
                    className={choices.covariates.includes(covariate.key) ? 'chip chip-on stage-choice' : 'chip stage-choice'}
                    onClick={() => onCovariate(covariate.key)}
                >
                    {covariate.label}
                </button>
            ))}
        </div>
        <div className="segmented stage-penalty" role="radiogroup" aria-label="How to fit">
            {PENALTIES.map(penalty => (
                <button
                    key={penalty.key}
                    type="button"
                    role="radio"
                    aria-checked={choices.penalty === penalty.key}
                    className={choices.penalty === penalty.key ? 'segment segment-on' : 'segment'}
                    onClick={() => onPenalty(penalty.key)}
                >
                    {penalty.label}
                </button>
            ))}
        </div>
    </>
);
