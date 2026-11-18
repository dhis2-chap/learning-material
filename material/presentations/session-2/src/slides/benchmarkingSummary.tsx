import './choosingGoals.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// The end of part 3: what to remember about benchmarking many models. From the "Overall points" in the planning notes
// for Session 2.

const TITLE = 'Summary: benchmarking many models';

const POINTS = [
    <><strong>A backtest of one model is a fair picture.</strong> It shows how that model is likely to do on new data.</>,
    <><strong>The more models you try, the less fair the picture of the best one.</strong> Its score is likely to be too optimistic.</>,
    <><strong>The best model is often both good and lucky.</strong> The benchmark does not show how much of each.</>,
];

export const benchmarkingSummary: Slide = {
    title: TITLE,
    part: 2,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading kicker="Summary" title="Benchmarking many models" />
            <Goals step={step} items={POINTS} />
            <div className={step < POINTS.length ? 'choosing-callout reveal-hidden' : 'choosing-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p><strong>Take home:</strong> trying many models can help you find a better one, but do not take the score of the best model as it is.</p>
                </Callout>
            </div>
        </>
    ),
};
