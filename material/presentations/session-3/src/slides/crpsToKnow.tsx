import './crpsToKnow.css';
import { Callout, Goals, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';

// The one slide on what we think is worth knowing about CRPS, from the planning notes for Session 3: the formula is
// not important, what CRPS captures is.

const POINTS = [
    N_('<strong>One number for how far a forecast is from what was reported.</strong> In cases, like MAE. Lower is better.'),
    N_('<strong>A forecast says two things: what the model expects, and how sure it is.</strong> The model gives many predicted values (samples). Their median is what it expects. How spread out they are is how sure it is.'),
    N_('<strong>MAE uses only the median. CRPS uses all the predicted values.</strong> So CRPS can tell two models apart when MAE cannot: the same median, but one is too sure and the other is not.'),
];

export const crpsToKnow: Slide = {
    title: N_('What to know about CRPS'),
    part: 0,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading kicker={i18n.t('From last week')} title={i18n.t('What to know about CRPS')} />
            <Goals step={step} items={POINTS.map(point => rich(i18n.t(point)))} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p>{i18n.t('You do not need to know the formula. Know that CRPS uses everything the forecast says, and generally we recommend using it instead of MAE when you compare models.')}</p>
                </Callout>
            </div>
        </>
    ),
};
