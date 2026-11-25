import './crpsToKnow.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// The one slide on what we think is worth knowing about CRPS, from the planning notes for Session 3: the formula is
// not important, what CRPS captures is.

const POINTS = [
    <><strong>One number for how far a forecast is from what was reported.</strong> In cases, like MAE. Lower is better.</>,
    <><strong>MAE looks only at the median. CRPS looks at all the predicted values (samples).</strong> The band in the plot is a picture of them.</>,
    <><strong>A forecast with one single value gets the same CRPS as MAE.</strong> A spread that fits makes CRPS lower. Too little or too much helps less.</>,
];

export const crpsToKnow: Slide = {
    title: 'What to know about CRPS',
    part: 0,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading kicker="From last week" title="What to know about CRPS" />
            <Goals step={step} items={POINTS} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p>You do not need to know the formula. Know that CRPS looks at all the predicted values, and use it instead of MAE when you compare models.</p>
                </Callout>
            </div>
        </>
    ),
};
