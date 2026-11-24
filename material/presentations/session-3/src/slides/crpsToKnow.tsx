import './crpsToKnow.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// The one slide on what we think is worth knowing about CRPS, from the planning notes for Session 3: the formula is
// not important, what CRPS captures is.

const POINTS = [
    <><strong>One number for how far a forecast is from what was reported.</strong> Lower is better.</>,
    <><strong>It is measured in cases, like MAE.</strong></>,
    <><strong>MAE looks only at the median. CRPS looks at the whole forecast:</strong> the median and the band around it.</>,
    <><strong>A forecast with no band gets the same CRPS as MAE.</strong> A band that fits makes CRPS lower. A band that is too narrow or too wide helps less.</>,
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
                    <p>You do not need to know the formula.</p>
                </Callout>
            </div>
        </>
    ),
};
