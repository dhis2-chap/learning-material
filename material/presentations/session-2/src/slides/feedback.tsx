import { Heading, Points, type Slide } from '@learning-material/deck';

// The 12 answers to Session 1's feedback question "What should we explain better next week?", grouped.
const ITEMS = [
    <>
        <strong>Metrics:</strong> 7 of 12 answers, naming MAE, CRPS and the bands.
    </>,
    <>
        <strong>Evaluation plots vs metrics: </strong>Difference in what they give
    </>,
    <>
        <strong>Data leakage.</strong> We do not go into it this week.
    </>,
    <>
        <strong>The model terms</strong> (glossary). When we say “model”, we mean a configured model.
    </>,
    <>
        <strong>What is “good enough”?</strong> Most of today is about this: how to choose a model, and when to trust it.
    </>,
    <>
        <strong>Which covariates make a real difference.</strong> Not today: we come back to it in a later session.
    </>,
];

export const feedback: Slide = {
    title: 'Feedback from last session',
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title="Feedback from last session" />
            <Points step={step} items={ITEMS} />
        </>
    ),
};
