import { Goals, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';

// Part 3, after the experiments: what they showed, in words. The three points are from the planning notes for
// Session 2 ("The more models you try").

const TITLE = N_('Three things happen as you try more models');

const THINGS = [
    N_('<strong>The model you pick gets better.</strong> With more models to choose from, the best of them is more likely to be a good one.'),
    N_('<strong>Its score looks better than it really is.</strong> The best of many has often also been lucky on the backtest data. On new data it does worse than its score says.'),
    N_('<strong>It is more likely that it only looks better than the baseline model.</strong> If the one with the best score among 10 models scores 5% better than the baseline model, you can trust that more than if it has the best score among 100.'),
];

export const moreModels: Slide = {
    title: TITLE,
    part: 2,
    steps: THINGS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('What the experiments showed, in words.')} />
            <Goals step={step} items={THINGS.map(thing => rich(i18n.t(thing)))} />
        </>
    ),
};
