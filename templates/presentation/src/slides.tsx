import { Card, Cards, Goals, Heading, Note, Quiz, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { useCaseSeries, useDataset } from '@learning-material/data';
import { BaselineExplorer } from '@learning-material/teaching';
// To build on an earlier presentation, import its slides and reuse them, e.g. as a recap:
// import { session1 } from '@learning-material/session-1/slides';
// import { reuseSlides } from '@learning-material/deck';
// ...reuseSlides(session1.slides.slice(-2), 0)

const TITLE = '__TITLE__';
const LABEL = '__LABEL__';
const SUMMARY = '__SUMMARY__';
const PARTS = ['Part one', 'Part two'];

/** Slides that read data are components, so they can use hooks. */
const DataSlide = () => {
    const dataset = useDataset();
    const series = useCaseSeries();
    if (series.cases.length < 13)
        return <Note>{series.name || 'This org unit'} has fewer than 13 monthly values in {dataset.name}. Pick another org unit or dataset.</Note>;
    return (
        <>
            <Heading title={`Cases in ${series.name}`} lede={`From ${dataset.source === 'chap' ? 'Chap Core' : 'the synthetic example'}: ${dataset.name}.`} />
            <BaselineExplorer data={series} />
        </>
    );
};

export const presentation: Presentation = {
    slug: '__SLUG__',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={`Capacity building · ${LABEL}`} title={TITLE} lede={SUMMARY} parts={PARTS} />,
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
            notes: 'Speaker notes go here. Press N during the presentation to show them.',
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
        { title: 'Look at the data', part: 1, content: () => <DataSlide /> },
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
