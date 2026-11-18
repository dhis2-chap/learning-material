import { Goals, Heading, type Slide } from '@learning-material/deck';

// Part 3, after the experiments: what they showed, in words. The three points are from the planning notes for
// Session 2 ("The more models you try").

const TITLE = 'Three things happen as you try more models';

const THINGS = [
    <><strong>The model you pick gets better.</strong> With more models to choose from, the best of them is more likely to be a good one.</>,
    <><strong>Its score looks better than it really is.</strong> The best of many has often also been lucky on the backtest data. On new data it does worse than its score says.</>,
    <><strong>It is more likely that it only looks better than the baseline model.</strong> A model that is 5% better than the baseline model is less to trust as the best of 100 models than as the best of 10.</>,
];

export const moreModels: Slide = {
    title: TITLE,
    part: 2,
    steps: THINGS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} lede="What the experiments showed, in words." />
            <Goals step={step} items={THINGS} />
        </>
    ),
};
