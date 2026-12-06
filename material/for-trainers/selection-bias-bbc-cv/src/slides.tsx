import { i18n, N_, TitleSlide, type Presentation } from '@learning-material/deck';
import { anywhereInTime, comparedWithToday, limits, manyDrawsSlide, pickAgain, scoreTable, sharedLuck, whichMonths, whoWins, whyCautious } from './slides/bbcSlides';

// A method note for the team, outside the webinar decks: how BBC-CV (a bootstrap over the split points of an
// evaluation) could estimate the selection bias of the best model. A proposal to discuss; Chap does not do this.
// The scores are made up (src/bbc.ts), so the slides can show what a real evaluation cannot: the long-run scores.

const TITLE = N_('Estimating selection bias with BBC-CV');
const LABEL = N_('Method note');

export const presentation: Presentation = {
    slug: 'selection-bias-bbc-cv',
    label: LABEL,
    title: TITLE,
    parts: [],
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={i18n.t(LABEL)}
                    title={i18n.t(TITLE)}
                    lede={i18n.t('The best model in an evaluation looks better than it is. BBC-CV estimates by how much, from the scores the evaluation already has. A proposal to discuss: the method is published for independent observations, using it on split points is our adaptation, and it is not in Chap.')}
                />
            ),
        },
        scoreTable,
        whichMonths,
        pickAgain,
        manyDrawsSlide,
        whoWins,
        whyCautious,
        anywhereInTime,
        sharedLuck,
        comparedWithToday,
        limits,
    ],
};
