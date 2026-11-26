import './bestPractice.css';
import { Heading, Points, type Slide } from '@learning-material/deck';

// The path through an evaluation that the three sessions add up to, and what we can say about how much data it needs.
// It extends 'Current model selection flow in Chap' from Session 2 with what Session 3 adds: estimate the selection
// bias, then check the model against the baseline model again. The estimate is not released in Chap (chap-core#939),
// and the team has not settled on a number of split points: both slides say so.

const STEPS: { title: string; what: string; from: string; experimental?: boolean }[] = [
    { title: 'Pick a few configured models', what: 'More models make the best score more optimistic.', from: 'Session 2' },
    { title: 'Include baseline models (usually seasonal shift persistence)', what: 'A model is only useful if it is better than them.', from: 'Session 1' },
    { title: 'Evaluate them all the same way', what: 'The same data and split points for every model.', from: 'Session 1 and 2' },
    { title: 'Compare using CRPS', what: 'It uses all the predicted values, MAE only the median.', from: 'Session 1 and 3' },
    { title: 'Look closer, then pick the best model', what: 'Look at both evaluation plots and the table with metrics. Drop clearly wrong models.', from: 'Session 2' },
    { title: 'Estimate the selection bias', what: 'How optimistic is the best score, for the models left?', from: 'Session 3', experimental: true },
    { title: 'Check that it still beats the baseline', what: 'Subtract the bias. Is it still clearly better?', from: 'Session 3' },
    { title: 'Monitor the model once it is in use', what: 'Does it keep forecasting well?', from: 'No session yet' },
];
const EXPERIMENTAL = STEPS.findIndex((item) => item.experimental);

/** Classes and aria for a part that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: [className, hide && 'reveal-hidden'].filter(Boolean).join(' ') || undefined,
    'aria-hidden': hide || undefined,
});

const BEST_TITLE = 'Best practice for evaluating models';

export const bestPracticePath: Slide = {
    title: BEST_TITLE,
    part: 1,
    steps: STEPS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={BEST_TITLE} />
            <ol className="best-path">
                {STEPS.map((item, index) => (
                    <li key={item.title} {...reveal(item.experimental ? 'best-experimental' : '', index > step)}>
                        <span className="goal-icon">{index + 1}</span>
                        <span className="best-step-title">
                            {item.title}
                            {item.experimental && <span className="best-tag">Experimental</span>}
                        </span>
                        <span className="best-step-what">{item.what}</span>
                        <span className="best-step-from">{item.from}</span>
                    </li>
                ))}
            </ol>
            <p {...reveal('note best-note', step < EXPERIMENTAL)}>
                Step {EXPERIMENTAL + 1} is not released in Chap yet. It is experimental, but we consider it best practice.
            </p>
        </>
    ),
};

const DATA_TITLE = 'How much data the evaluation needs';
const DATA_ITEMS = [
    <><strong>Several years of data.</strong> The evaluation should ideally cover more than one season, so one unusual year does not decide which model looks best.</>,
    <><strong>More split points give a steadier ranking and a better estimate of the selection bias.</strong> With few split points, the bias cannot be estimated at all.</>,
    <><strong>We have not settled on a number of split points.</strong> We are running experiments on this and will come back with advice.</>,
];

export const evaluationData: Slide = {
    title: DATA_TITLE,
    part: 1,
    steps: DATA_ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={DATA_TITLE} />
            <Points items={DATA_ITEMS} step={step} />
        </>
    ),
};
