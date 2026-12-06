import { Goals, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';

// Why the slides on selection bias come next: what we wanted (the third goal of 'What we want when we choose a
// model'), what the experiments from Session 2 showed, and a name for the gap. The question the rest of the part answers closes the next slide, the definition. The second point is what 'The best model, one year later' shows for the evaluation on 2021.

const TITLE = N_('The best model’s score is too optimistic');
const POINTS = [
    N_('<strong>We want to know how good the model we picked is on new data.</strong>'),
    N_('<strong>The best of many looks better in the evaluation than it is.</strong> In the experiment, the best of 21 models on 2021 did worse than the baseline model on 2022.'),
    N_('<strong>We call that gap selection bias.</strong>'),
];

export const whyTooOptimistic: Slide = {
    title: TITLE,
    part: 1,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} />
            <Goals step={step} items={POINTS.map(point => rich(i18n.t(point)))} />
        </>
    ),
};
