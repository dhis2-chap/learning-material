import { Card, Cards, Goals, Heading, Quiz, reuseSlides, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { latestForecast } from '@learning-material/slides';
// Slides from the library (packages/slides) show this presentation's own Chap snapshot; put them in with
// reuseSlides([...], part). To build on an earlier presentation, take its slides by title, e.g. as a recap ("Reuse
// slide" in `pnpm dev` copies this for the slide shown, with the package.json line it needs):
// import { presentation as session1 } from '@learning-material/session-1/slides';
// ...takeSlides(session1, ['Take home'], 0)
// A slide of your own that reads data is a component, so it can use hooks (useChapData, useDataset, useCaseSeries).

const TITLE = '__TITLE__';
const LABEL = '__LABEL__';
const SUMMARY = '__SUMMARY__';
const PARTS = ['Part one', 'Part two'];

export const presentation: Presentation = {
    slug: '__SLUG__',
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
            title: 'What you will be able to do',
            content: () => (
                <>
                    <Heading kicker="Today" title="By the end of this session you can…" />
                    <Goals items={['First learning goal.', 'Second learning goal.', 'Third learning goal.']} />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} question="The question this part answers?" />,
        },
        {
            title: 'Two ideas',
            part: 0,
            content: () => (
                <>
                    <Heading title="Two ideas" lede="One sentence that frames the slide." />
                    <Cards columns={2}>
                        <Card title="First idea"><p>Explain it in plain words.</p></Card>
                        <Card title="Second idea"><p>Explain it in plain words.</p></Card>
                    </Cards>
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={PARTS[1]} question="The question this part answers?" />,
        },
        ...reuseSlides([latestForecast], 1),
        {
            title: 'Quick check',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="A question for the room" />
                    <Quiz
                        question="Which answer is right?"
                        options={[
                            { label: 'This one', correct: true, explanation: 'Why it is right.' },
                            { label: 'That one', explanation: 'Why it is not.' },
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Take home',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways items={['First point to remember.', 'Second point to remember.']} />
                </>
            ),
        },
    ],
};
