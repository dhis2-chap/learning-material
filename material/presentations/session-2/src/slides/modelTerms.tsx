import './modelTerms.css';
import { Fragment } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { GlossaryPointer } from './glossary';

// The four stages from Session 1 ('One word, several things' and the ModelStages demo) as one static picture, for the
// participant who asked for the model terms in a diagram. One example runs through it: Session 1's regression package
// with rainfall and temperature as covariates.

interface Stage {
    term: string;
    /** The step that leads to this stage, written under the arrow before it. */
    action?: string;
    what: string;
    /** The running example; the forecast shows a small band instead. */
    example?: string;
}

const STAGES: Stage[] = [
    {
        term: N_('Modeling package'),
        what: N_('The model’s code, with choices still open. It cannot forecast yet.'),
        example: N_('A regression package'),
    },
    {
        term: N_('Configured model'),
        action: N_('configure'),
        what: N_('Covariates and hyperparameters chosen.'),
        example: N_('Rainfall and temperature as covariates'),
    },
    {
        term: N_('Trained model'),
        action: N_('train'),
        what: N_('Has learned from historical data. This is what makes the forecast.'),
        example: N_('Has learned how cases follow rainfall and temperature'),
    },
    {
        term: N_('Forecast'),
        action: N_('predict'),
        what: N_('Cases ahead, as many possible values, not one number.'),
    },
];

/** A small forecast: a middle line inside a band that widens further ahead. Decoration only. */
const Band = () => (
    <svg className="terms-band" viewBox="0 0 120 40" aria-hidden="true">
        <path d="M4 22 L40 19 L80 15 L116 12 L116 2 L80 7 L40 15 L4 20 Z M4 22 L40 19 L80 15 L116 12 L116 30 L80 24 L40 23 L4 24 Z" />
        <polyline points="4,22 40,19 80,15 116,12" />
    </svg>
);

/** Classes and aria for a part of the diagram that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

const ModelTermsDiagram = ({ step }: { step: number }) => (
    <div className="flow flow-4 model-terms">
        {STAGES.map((stage, index) => (
            <Fragment key={stage.term}>
                {stage.action && (
                    <div {...reveal('terms-arrow', index > step)}>
                        <span className="flow-arrow">→</span>
                        <span className="terms-action">{i18n.t(stage.action)}</span>
                    </div>
                )}
                <div {...reveal(`flow-step terms-step terms-step-${index}`, index > step)}>
                    <p className="terms-term">{i18n.t(stage.term)}</p>
                    <p className="terms-what">{i18n.t(stage.what)}</p>
                    {stage.example ? <p className="terms-example">{i18n.t(stage.example)}</p> : <Band />}
                </div>
            </Fragment>
        ))}
    </div>
);

/** The texts under the boxes: model template, backtest, evaluation and the glossary. */
const NOTES = 4;

export const modelTerms: Slide = {
    title: N_('The model terms in one picture'),
    part: 0,
    steps: STAGES.length - 1 + NOTES,
    content: ({ step }) => {
        /** The texts under the boxes come one at a time, after the last box. */
        const note = (className: string, index: number) => reveal(className, step < STAGES.length + index);
        return (
            <>
                <Heading kicker={i18n.t('Recap')} title={i18n.t('The model terms in one picture')} />
                <ModelTermsDiagram step={step} />
                <p {...note('muted terms-note', 0)}>
                    {rich(i18n.t('Chap’s screens still say <em>model template</em> for a modeling package.'))}
                </p>
                <p {...note('terms-note', 1)}>
                    {rich(i18n.t('<strong>Backtest:</strong> go back in the historical data, let a model forecast ahead from there, and compare with what was reported.'))}
                </p>
                <p {...note('terms-note terms-note-next', 2)}>
                    {rich(i18n.t('<strong>Evaluation:</strong> finding out how well one or more models work. A wider word than backtest: usually by backtesting, read through metrics and plots.'))}
                </p>
                <div {...note('terms-glossary', 3)}>
                    <GlossaryPointer />
                </div>
            </>
        );
    },
};
