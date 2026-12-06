import './usualFlow.css';
import { Fragment } from 'react';
import { Heading, i18n, N_, type Slide } from '@learning-material/deck';

// The usual flow for finding the best model, from the planning notes for Session 2: six steps in two rows, shown one
// at a time. What goes wrong with it comes on the slides after; this slide only shows the flow.

const STEPS: { title: string; what: string }[] = [
    { title: N_('Pick modeling packages'), what: N_('The ones that could fit your disease and your data.') },
    { title: N_('Make configured models'), what: N_('A few for each package, with different covariates and hyperparameters.') },
    { title: N_('Evaluate them all'), what: N_('Run a backtest of every configured model on the same data. Look at evaluation plots.') },
    { title: N_('Compute metrics'), what: N_('The same metrics for every configured model, for example CRPS.') },
    { title: N_('Compare with the baselines'), what: N_('Is the configured model better than the baseline models?') },
    { title: N_('Pick the top one'), what: N_('The configured model with the best metrics.') },
];

/** How many steps there are in a row; no arrow is drawn between the last of one row and the first of the next. */
const PER_ROW = 3;

/** Classes and aria for a part of the picture that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

const UsualFlow = ({ step }: { step: number }) => (
    <div className="flow usual-flow">
        {STEPS.map((item, index) => (
            <Fragment key={item.title}>
                {index % PER_ROW !== 0 && <span {...reveal('flow-arrow', index > step)}>→</span>}
                <div {...reveal(index === STEPS.length - 1 ? 'flow-step flow-step-rule usual-step' : 'flow-step usual-step', index > step)}>
                    <p className="usual-step-title">
                        <span className="goal-icon">{index + 1}</span>
                        {i18n.t(item.title)}
                    </p>
                    <p className="usual-step-what">{i18n.t(item.what)}</p>
                </div>
            </Fragment>
        ))}
    </div>
);

export const usualFlow: Slide = {
    title: N_('Current model selection flow in Chap'),
    part: 1,
    steps: STEPS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Current model selection flow in Chap')} />
            <UsualFlow step={step} />
        </>
    ),
};
