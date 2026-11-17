import { Heading, Points, type Slide } from '@learning-material/deck';

// The 12 answers to Session 1's feedback question "What should we explain better next week?", grouped.
const ITEMS = [
    <>
        <strong>Metrics:</strong> 7 of 12 answers, naming MAE, CRPS and the bands. We go through them again, more slowly, with one
        forecast as the example.
    </>,
    <>
        <strong>A plot or a metric?</strong> What the evaluation plot shows that a number does not, and why we still need the number.
    </>,
    <>
        <strong>Overfitting and data leakage</strong>, which lead into today’s main topic.
    </>,
    <>
        <strong>The model terms</strong> in one picture, and a glossary.
    </>,
    <>
        <strong>What is “good enough”?</strong> Most of today is about this: how to choose a model, and when to trust it.
    </>,
    <>
        <strong>Which covariates make a real difference.</strong> Not today: we come back to it in a later session.
    </>,
];

export const feedback: Slide = {
    title: 'What you asked us to explain better',
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title="What you asked us to explain better" lede="12 of you answered “What should we explain better next week?” last time." />
            <Points step={step} items={ITEMS} />
        </>
    ),
};
