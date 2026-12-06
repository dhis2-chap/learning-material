import { Heading, i18n, N_, Note, Points, rich, type Slide } from '@learning-material/deck';

// Names the method the next four slides walk through, where it comes from, and that it is one way among several.
const TITLE = N_('One way to estimate the selection bias: bootstrapping cross-validation');
const ITEMS = [
    N_('There is more than one way to estimate the selection bias. The next slides show <strong>one</strong> of them.'),
    N_('We call it <strong>bootstrapping cross-validation</strong>. It needs no separate test set. It uses the scores the evaluation already has.'),
    N_('The published method assumes that the observations are independent of each other. Scores from neighbouring months are not, so we draw months in blocks. That part is our addition.'),
];

export const bbcCvIntro: Slide = {
    title: TITLE,
    part: 1,
    steps: ITEMS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} />
            <Points items={ITEMS.map(item => rich(i18n.t(item)))} step={step} />
            <Note>{i18n.t('Source, where it is called BBC-CV: Tsamardinos, Greasidou and Borboudakis (2018), Bootstrapping the out-of-sample predictions for efficient and accurate cross-validation, Machine Learning 107.')}</Note>
        </>
    ),
};
