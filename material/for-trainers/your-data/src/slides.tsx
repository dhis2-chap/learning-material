import type { ReactNode } from 'react';
import { Card, Cards, Heading, i18n, N_, Note, rich, takeSlides, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { useCaseSeries, useDataset } from '@learning-material/data';
import { session1 } from '@learning-material/session-1/slides';
import { BaselineExplorer, BaselineGrid } from '@learning-material/teaching';

const TITLE = N_('Same slides, your data');
const LABEL = N_('Demo');
const SUMMARY = N_('Run the same interactive slides on the synthetic example or on a dataset in your Chap Core server.');
const PARTS = [N_('Switch the data'), N_('Build on earlier sessions')];

/** The current source in one line, so nobody mistakes synthetic numbers for real ones. */
const SourceLine = () => {
    const dataset = useDataset();
    const series = useCaseSeries();
    return (
        <Note>
            {dataset.source === 'chap'
                ? rich(i18n.t('Showing <strong>{{series}}</strong> from Chap Core dataset <strong>{{dataset}}</strong>. Change it with the data button in the top bar.', {
                    series: series.name,
                    dataset: dataset.name,
                }))
                : rich(i18n.t('Showing <strong>{{series}}</strong> from the <strong>synthetic example</strong>. Change it with the data button in the top bar.', {
                    series: series.name,
                }))}
        </Note>
    );
};

/** Baselines need at least a year of monthly values to know the season. */
const WithEnoughData = ({ children }: { children: (series: ReturnType<typeof useCaseSeries>) => ReactNode }) => {
    const series = useCaseSeries();
    const dataset = useDataset();
    if (dataset.periodType !== 'month') return <Note>{i18n.t('These slides use monthly data; {{dataset}} has {{periodType}} periods.', { dataset: dataset.name, periodType: dataset.periodType })}</Note>;
    if (series.cases.length < 13) return <Note>
                {series.name
                    ? i18n.t('{{orgUnit}} has fewer than 13 monthly values. Pick another org unit or dataset.', { orgUnit: series.name })
                    : i18n.t('This org unit has fewer than 13 monthly values. Pick another org unit or dataset.')}
            </Note>;
    return <>{children(series)}</>;
};

const ExplorerSlide = () => (
    <>
        <Heading title={i18n.t('One baseline, your district')} lede={i18n.t('Pick a rule. The forecast is recalculated in the browser from the data you chose.')} />
        <WithEnoughData>{series => <BaselineExplorer data={series} />}</WithEnoughData>
        <SourceLine />
    </>
);

const GridSlide = () => (
    <>
        <Heading title={i18n.t('All four baselines')} lede={i18n.t('Same scale, same data. Which rule would you trust here?')} />
        <WithEnoughData>{series => <BaselineGrid data={series} />}</WithEnoughData>
        <SourceLine />
    </>
);

/** Session 1's summary, reused as-is: later presentations build on earlier ones instead of copying them. */
const recap = takeSlides(session1, ['Take home'], 1);

export const presentation: Presentation = {
    slug: 'your-data',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('For trainers · {{label}}', { label: i18n.t(LABEL) })} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('Two sources, one format'),
            content: () => (
                <>
                    <Heading title={i18n.t('Two sources, one format')} lede={i18n.t('Slides do not care where the numbers come from.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Synthetic example')}>
                            <p>{i18n.t('Bundled with every presentation. Works offline, and the same numbers appear every time, so slide text can describe them.')}</p>
                        </Card>
                        <Card title={i18n.t('A dataset in Chap Core')}>
                            <p>{i18n.t('Loaded from your Chap server. Participants see their own districts. Use it when the point of a slide does not depend on specific numbers.')}</p>
                        </Card>
                    </Cards>
                    <Note>{i18n.t("Both arrive as Chap observation rows: period, org unit, feature and value. A slide asks for one org unit's series and draws it.")}</Note>
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} question={i18n.t('What do the baselines say about your own data?')} />,
        },
        {
            title: N_('One baseline, your district'),
            part: 0,
            content: () => <ExplorerSlide />,
        },
        { title: N_('All four baselines'), part: 0, content: () => <GridSlide /> },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} question={i18n.t('How does a new session reuse an old one?')} />,
        },
        ...recap,
        {
            title: N_('How to make your own'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('For trainers')} title={i18n.t('How to make your own')} />
                    <Takeaways
                        items={[
                            rich(i18n.t('Run <command/>, or ask Claude to use the <skill/> skill.'), {
                                command: <code>{'pnpm new my-session --title "…"'}</code>,
                                skill: <code>{'new-presentation'}</code>,
                            }),
                            i18n.t('Use the shared slide blocks and teaching blocks, so every session looks the same.'),
                            rich(i18n.t('Take slides from an earlier session with <takeSlides/> instead of copying them.'), { takeSlides: <code>{'takeSlides'}</code> }),
                            i18n.t('Keep the synthetic example for slides whose text names specific numbers.'),
                        ]}
                    />
                </>
            ),
        },
    ],
};
