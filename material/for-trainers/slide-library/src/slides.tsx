import { Heading, Points, reuseSlides, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { LIBRARY } from '@learning-material/slides';

const TITLE = 'Slide library';
const LABEL = 'For trainers';
const SUMMARY = 'Slides any presentation can include, each showing the Chap data saved with that presentation.';
const PARTS = ['Slides with Chap data'];

/**
 * Every slide in packages/slides, titled by the name to import it by. Here they show this presentation's copy of the
 * shared Chap snapshot, which is what a new presentation starts with.
 */
export const presentation: Presentation = {
    slug: 'slide-library',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={LABEL} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'How to use a slide from the library',
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="How to use a slide from the library" />
                    <Points
                        step={step}
                        items={[
                            <>Import it by the name in its slide title: <code>{"import { latestForecast } from '@learning-material/slides'"}</code>.</>,
                            <>Put it in a part of your deck: <code>...reuseSlides([latestForecast], 1)</code>.</>,
                            <>It shows the Chap data saved with your presentation, so it does not change when the library or the shared data changes.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} />,
        },
        ...reuseSlides(LIBRARY.map(({ name, slide }) => ({ ...slide, title: `${name}: ${slide.title}` })), 0),
    ],
};
