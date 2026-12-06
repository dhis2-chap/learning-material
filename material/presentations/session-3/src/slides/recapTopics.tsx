import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';

// What the recap covers, from the planning notes for Session 3. Only the first point is said to come from the
// feedback: the notes say many asked for CRPS again. Replace with the grouped answers to Session 2's feedback question
// ("What should we explain better next week?", on for-trainers/quiz-results) when they have been read.
const ITEMS = [
    N_('<strong>CRPS.</strong> Many of you asked us to go through it again.'),
    N_('<strong>What it means that a model is too certain</strong>, or too uncertain.'),
    N_('<strong>Evaluating many models:</strong> why the best one looks better than it is.'),
];

export const recapTopics: Slide = {
    title: N_('What we go through again today'),
    part: 0,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker={i18n.t('From last week')} title={i18n.t('What we go through again today')} />
            <Points step={step} items={ITEMS.map(item => rich(i18n.t(item)))} />
        </>
    ),
};
