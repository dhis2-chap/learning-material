import { TitleSlide, type Presentation } from '@learning-material/deck';
import { practiceSlides } from '@learning-material/session-2/slides';

// The practice set of Session 2. For now it holds the slides taken out of the session (`practiceSlides` in Session 2's
// slides.tsx): they stay in Session 2's folder and show its saved backtest, so both read the same numbers.

const TITLE = 'Practice after Session 2';
const LABEL = 'Session 2 · Practice';
const SUMMARY = 'Three slides to try alone: how MAE, RMSE and CRPS count the same forecasts differently. About 10 minutes.';
const PARTS = ['What each metric weighs most'];

export const presentation: Presentation = {
    slug: 'session-2-practice',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={LABEL} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        ...practiceSlides.map(slide => ({ ...slide, part: 0 })),
    ],
};
