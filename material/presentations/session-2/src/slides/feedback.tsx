import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';

// The 12 answers to Session 1's feedback question "What should we explain better next week?", grouped.
const ITEMS = [
    N_('<strong>Metrics:</strong> 7 of 12 answers, naming MAE, CRPS and the bands.'),
    N_('<strong>Evaluation plots vs metrics: </strong>Difference in what they give'),
    N_('<strong>Data leakage.</strong> We do not go into it this week.'),
    N_('<strong>The model terms</strong> (glossary). When we say “model”, we mean a configured model.'),
    N_('<strong>What is “good enough”?</strong> Most of today is about this: how to choose a model, and when to trust it.'),
    N_('<strong>Which covariates make a real difference.</strong> Not today: we come back to it in a later session.'),
];

export const feedback: Slide = {
    title: N_('Feedback from last session'),
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Feedback from last session')} />
            <Points step={step} items={ITEMS.map(item => rich(i18n.t(item)))} />
        </>
    ),
};
