import { Heading, i18n, N_, Points, reuseSlides, rich, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { LIBRARY } from '@learning-material/slides';

const TITLE = N_('Slide library');
const LABEL = N_('For trainers');
const SUMMARY = N_('Slides any presentation can include, each showing the Chap data saved with that presentation.');
const PARTS = [N_('Slides with Chap data')];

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
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('How to use a slide from the library'),
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('How to use a slide from the library')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('Import it by the name in its slide title: <import/>.'), {
                                import: <code>{"import { latestForecast } from '@learning-material/slides'"}</code>,
                            }),
                            rich(i18n.t('Put it in a part of your deck: <reuse/>.'), { reuse: <code>{'...reuseSlides([latestForecast], 1)'}</code> }),
                            i18n.t('It shows the Chap data saved with your presentation, so it does not change when the library or the shared data changes.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} />,
        },
        ...reuseSlides(LIBRARY.map(({ name, slide }) => ({ ...slide, title: `${name}: ${slide.title}` })), 0),
    ],
};
