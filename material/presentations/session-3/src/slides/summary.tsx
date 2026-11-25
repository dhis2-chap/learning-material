import './crpsToKnow.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// The last slide before the feedback questions: what to remember from part 2. The recap in part 1 is not summed up
// again. The points are the ones the slides on selection bias and the best-practice path make.

const TITLE = 'Summary: finding the best model';

const POINTS = [
    <><strong>The best of many models looks better in the evaluation than it is.</strong> It is partly good and partly lucky. That gap is the selection bias.</>,
    <><strong>The selection bias is larger the more models you compare,</strong> the closer they are in how good they really are, and the less data the evaluation has.</>,
    <><strong>It can be estimated from the evaluation you already have.</strong> The estimate is rough, and comes in a later version of Chap.</>,
    <><strong>Subtract the selection bias, then check against the baseline model again.</strong> Is the model you picked still clearly better?</>,
];

export const sessionSummary: Slide = {
    title: TITLE,
    part: 1,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading kicker="Summary" title="Finding the best model" />
            <Goals step={step} items={POINTS} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p><strong>Take home:</strong> report the score you expect on new data, not the score on the evaluation.</p>
                </Callout>
            </div>
        </>
    ),
};
