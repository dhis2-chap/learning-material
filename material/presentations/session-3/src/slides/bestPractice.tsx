import './bestPractice.css';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';

// The path through an evaluation that the three sessions add up to, and what we can say about how much data it needs.
// It extends 'Current model selection flow in Chap' from Session 2 with what Session 3 adds: estimate the selection
// bias, then check the model against the baseline model again. The estimate is not released in Chap (chap-core#939),
// and the team has not settled on a number of split points: both slides say so.

const STEPS: { title: string; what: string; from: string; experimental?: boolean }[] = [
    { title: N_('Pick a few configured models'), what: N_('More models make the best score more optimistic.'), from: N_('Session 2') },
    { title: N_('Include baseline models (usually seasonal shift persistence)'), what: N_('A model is only useful if it is better than them.'), from: N_('Session 1') },
    { title: N_('Evaluate them all the same way'), what: N_('The same data and split points for every model.'), from: N_('Session 1 and 2') },
    { title: N_('Compare using CRPS'), what: N_('It uses all the predicted values, MAE only the median.'), from: N_('Session 1 and 3') },
    { title: N_('Look closer, then pick the best model'), what: N_('Look at both evaluation plots of the top models and the table with metrics.'), from: N_('Session 2') },
    { title: N_('Estimate the selection bias'), what: N_('How optimistic is the best score, for the models left?'), from: N_('Session 3'), experimental: true },
    { title: N_('Check that it still beats the baseline'), what: N_('Subtract the bias. Is it still clearly better?'), from: N_('Session 3') },
    { title: N_('Monitor the model once it is in use'), what: N_('Does it keep forecasting well?'), from: N_('No session yet') },
];
const EXPERIMENTAL = STEPS.findIndex((item) => item.experimental);

/** Classes and aria for a part that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: [className, hide && 'reveal-hidden'].filter(Boolean).join(' ') || undefined,
    'aria-hidden': hide || undefined,
});

const BEST_TITLE = N_('Best practice for evaluating models');

export const bestPracticePath: Slide = {
    title: BEST_TITLE,
    part: 1,
    steps: STEPS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(BEST_TITLE)} />
            <ol className="best-path">
                {STEPS.map((item, index) => (
                    <li key={item.title} {...reveal(item.experimental ? 'best-experimental' : '', index > step)}>
                        <span className="goal-icon">{index + 1}</span>
                        <span className="best-step-title">
                            {i18n.t(item.title)}
                            {item.experimental && <span className="best-tag">{i18n.t('Experimental')}</span>}
                        </span>
                        <span className="best-step-what">{i18n.t(item.what)}</span>
                        <span className="best-step-from">{i18n.t(item.from)}</span>
                    </li>
                ))}
            </ol>
            <p {...reveal('note best-note', step < EXPERIMENTAL)}>
                {i18n.t('Step {{number}} is not released in Chap yet. It is experimental, but we consider it best practice.', { number: EXPERIMENTAL + 1 })}
            </p>
        </>
    ),
};

const DATA_TITLE = N_('How much data the evaluation needs');
const DATA_ITEMS = [
    N_('<strong>Several years of data.</strong> The evaluation should ideally cover more than one season, so one unusual year does not decide which model looks best.'),
    N_('<strong>More split points give a steadier ranking and a better estimate of the selection bias.</strong> With few split points, the bias cannot be estimated at all.'),
    N_('<strong>We have not settled on a number of split points.</strong> We are running experiments on this and will come back with advice.'),
];

export const evaluationData: Slide = {
    title: DATA_TITLE,
    part: 1,
    steps: DATA_ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(DATA_TITLE)} />
            <Points items={DATA_ITEMS.map(item => rich(i18n.t(item)))} step={step} />
        </>
    ),
};
