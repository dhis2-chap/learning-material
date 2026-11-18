import './choosingGoals.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// The end of part 3: what to remember about evaluating many models. From the "Overall points" in the planning notes
// for Session 2.

const TITLE = 'Summary: evaluating many models';

const POINTS = [
    <><strong>A backtest of one model is a fair picture.</strong> It shows how that model is likely to do on new data.</>,
    <><strong>The more models you try, the less you can trust the score of the best one.</strong> It is likely to be too optimistic.</>,
    <><strong>The best model is often both good and lucky.</strong> Evaluating many models does not show how much of each.</>,
];

export const benchmarkingSummary: Slide = {
    title: TITLE,
    part: 2,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading kicker="Summary" title="Evaluating many models" />
            <Goals step={step} items={POINTS} />
            <div className={step < POINTS.length ? 'choosing-callout reveal-hidden' : 'choosing-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p><strong>Take home:</strong> trying many models can help you find a better one, but do not take the score of the best model as it is.</p>
                </Callout>
            </div>
        </>
    ),
};
