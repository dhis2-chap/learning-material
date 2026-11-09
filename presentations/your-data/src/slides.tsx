import type { ReactNode } from 'react';
import { Card, Cards, Heading, Note, reuseSlides, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { useCaseSeries, useDataset } from '@learning-material/data';
import { session1 } from '@learning-material/session-1/slides';
import { BaselineExplorer, BaselineGrid } from '@learning-material/teaching';

const TITLE = 'Same slides, your data';
const LABEL = 'Demo';
const SUMMARY = 'Run the same interactive slides on the synthetic example or on a dataset in your Chap Core server.';
const PARTS = ['Switch the data', 'Build on earlier sessions'];

/** The current source in one line, so nobody mistakes synthetic numbers for real ones. */
const SourceLine = () => {
    const dataset = useDataset();
    const series = useCaseSeries();
    return (
        <Note>
            Showing <strong>{series.name}</strong> from {dataset.source === 'chap' ? <>Chap Core dataset <strong>{dataset.name}</strong></> : <>the <strong>synthetic example</strong></>}.
            Change it with the data button in the top bar.
        </Note>
    );
};

/** Baselines need at least a year of monthly values to know the season. */
const WithEnoughData = ({ children }: { children: (series: ReturnType<typeof useCaseSeries>) => ReactNode }) => {
    const series = useCaseSeries();
    const dataset = useDataset();
    if (dataset.periodType !== 'month') return <Note>These slides use monthly data; {dataset.name} has {dataset.periodType} periods.</Note>;
    if (series.cases.length < 13) return <Note>{series.name || 'This org unit'} has fewer than 13 monthly values. Pick another org unit or dataset.</Note>;
    return <>{children(series)}</>;
};

const ExplorerSlide = () => (
    <>
        <Heading title="One baseline, your district" lede="Pick a rule. The forecast is recalculated in the browser from the data you chose." />
        <WithEnoughData>{series => <BaselineExplorer data={series} />}</WithEnoughData>
        <SourceLine />
    </>
);

const GridSlide = () => (
    <>
        <Heading title="All four baselines" lede="Same scale, same data. Which rule would you trust here?" />
        <WithEnoughData>{series => <BaselineGrid data={series} />}</WithEnoughData>
        <SourceLine />
    </>
);

/** Session 1's summary, reused as-is: later presentations build on earlier ones instead of copying them. */
const recap = reuseSlides(session1.slides.filter(slide => slide.title === 'Take home'), 1);

export const presentation: Presentation = {
    slug: 'your-data',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={`For trainers · ${LABEL}`} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'Two sources, one format',
            content: () => (
                <>
                    <Heading title="Two sources, one format" lede="Slides do not care where the numbers come from." />
                    <Cards columns={2}>
                        <Card title="Synthetic example">
                            <p>Bundled with every presentation. Works offline, and the same numbers appear every time, so slide text can describe them.</p>
                        </Card>
                        <Card title="A dataset in Chap Core">
                            <p>Loaded from your Chap server. Participants see their own districts. Use it when the point of a slide does not depend on specific numbers.</p>
                        </Card>
                    </Cards>
                    <Note>Both arrive as Chap observation rows: period, org unit, feature and value. A slide asks for one org unit's series and draws it.</Note>
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} question="What do the baselines say about your own data?" />,
        },
        {
            title: 'One baseline, your district',
            part: 0,
            notes: 'Open the data button top right. Pick “A dataset in Chap Core”, list datasets and pick one. With several org units, choose the district the room knows best.',
            content: () => <ExplorerSlide />,
        },
        { title: 'All four baselines', part: 0, content: () => <GridSlide /> },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={PARTS[1]} question="How does a new session reuse an old one?" />,
        },
        ...recap,
        {
            title: 'How to make your own',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="For trainers" title="How to make your own" />
                    <Takeaways
                        items={[
                            <>Run <code>pnpm new my-session --title "…"</code>, or ask Claude to use the <code>new-presentation</code> skill.</>,
                            <>Use the shared slide blocks and teaching blocks, so every session looks the same.</>,
                            <>Import slides from an earlier session with <code>reuseSlides</code> instead of copying them.</>,
                            <>Keep the synthetic example for slides whose text names specific numbers.</>,
                        ]}
                    />
                </>
            ),
        },
    ],
};
