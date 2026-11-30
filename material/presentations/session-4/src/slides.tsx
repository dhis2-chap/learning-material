import { Card, Cards, Goals, Heading, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
// An empty start. Slides from the library (packages/slides) go in with reuseSlides([...], part); slides from an
// earlier session by exact title with takeSlides (see AGENTS.md). A slide that reads data is a component, so it can
// use hooks (useChapData, useDataset, useCaseSeries).

const TITLE = 'Getting the data Chap needs with Open Geo Service';
const LABEL = 'Session 4';
const SUMMARY = 'How to get the climate and other data Chap needs with Open Geo Service.';
const PARTS = ['The data Chap needs', 'Getting it with Open Geo Service'];

export const presentation: Presentation = {
    slug: 'session-4',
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
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} question="What data does Chap need to make a forecast?" />,
        },
        {
            title: 'Placeholder for part one',
            part: 0,
            content: () => (
                <>
                    <Heading title="Placeholder for part one" lede="One sentence that frames the slide." />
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
            content: () => <SectionSlide part={1} of={PARTS.length} title={PARTS[1]} question="How do you get that data with Open Geo Service?" />,
        },
        {
            title: 'Placeholder for part two',
            part: 1,
            content: () => (
                <>
                    <Heading title="Placeholder for part two" lede="One sentence that frames the slide." />
                    <Cards columns={2}>
                        <Card title="First step"><p>Explain it in plain words.</p></Card>
                        <Card title="Second step"><p>Explain it in plain words.</p></Card>
                    </Cards>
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
