import './testSet.css';
import { Callout, Heading, Points, type Slide } from '@learning-material/deck';

// The obvious way to see the selection bias, before the slide on how Chap estimates it: set the newest data aside,
// never look at it while choosing, and score only the picked model on it. Then what that costs. A drawing with no
// data in it: ten years of a dataset, the last two held out.

const TITLE = 'A separate test set';
const YEARS = 10;
const HELD = 2;
const DRAWBACKS = [
    <><strong>Less data to pick the model on.</strong> And the newest years, which are most like the future, are the ones you set aside.</>,
    <><strong>A small test set gives a noisy score.</strong> One or two seasons can be a good or a bad year for every model.</>,
    <><strong>It works once.</strong> If you look at the test score and then pick or change models again, you have picked on the test set too. Its score then has the same selection bias.</>,
];
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');

export const separateTestSet: Slide = {
    title: TITLE,
    part: 1,
    steps: 2 + DRAWBACKS.length,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} lede="The obvious way to see the selection bias: set the newest data aside before you start." />
            <div className="test-set-row" role="img" aria-label={`A dataset of ${YEARS} years${step >= 1 ? `, the last ${HELD} set aside as a test set` : ', all used in the evaluation'}`}>
                {Array.from({ length: YEARS }, (_, index) => (
                    <span key={index} className={step >= 1 && index >= YEARS - HELD ? 'test-set-year test-set-held' : 'test-set-year'} />
                ))}
            </div>
            <p className="test-set-ends"><span>oldest data</span><span>newest data</span></p>
            <div className="test-set-labels">
                <span>
                    <strong>Evaluation</strong>
                    Score all the models here and pick the best.
                </span>
                <span className={`test-set-label-held${hide(step < 1)}`} aria-hidden={step < 1 || undefined}>
                    <strong>Test set</strong>
                    Only the model you picked, once.
                </span>
            </div>
            <div className={`test-set-points${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                <Points items={DRAWBACKS} step={step - 2} />
            </div>
            <div className={`test-set-callout${hide(step < 2 + DRAWBACKS.length)}`} aria-hidden={step < 2 + DRAWBACKS.length || undefined}>
                <Callout>
                    <p>Could we instead estimate it from the data we already have?</p>
                </Callout>
            </div>
        </>
    ),
};
