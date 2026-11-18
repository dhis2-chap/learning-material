import { TitleSlide, type Presentation } from '@learning-material/deck';
import { extraLeakageSlides, extraMetricSlides } from '@learning-material/session-2/slides';

// The extra material of Session 2, for those who want to go deeper: slides taken out of the session because they are
// too much for one session (`extraMetricSlides` and `extraLeakageSlides` in Session 2's slides.tsx). They stay in
// Session 2's folder and show its saved backtest, so both read the same numbers.

const TITLE = 'Extra material for Session 2';
const LABEL = 'Session 2 · Extra material';
const SUMMARY = 'For those who want to go deeper. These slides are more advanced than the session, and you do not need them to follow the next one.';
const PARTS = ['What each metric weighs most', 'Data leakage'];

export const presentation: Presentation = {
    slug: 'session-2-extra',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={LABEL} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        ...extraMetricSlides.map(slide => ({ ...slide, part: 0 })),
        ...extraLeakageSlides.map(slide => ({ ...slide, part: 1 })),
    ],
};
