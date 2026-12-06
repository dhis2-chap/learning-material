import { Card, Cards, Goals, Heading, i18n, N_, Quiz, reuseSlides, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { latestForecast } from '@learning-material/slides';
// Slides from the library (packages/slides) show this presentation's own Chap snapshot; put them in with
// reuseSlides([...], part). To build on an earlier presentation, take its slides by their exact title, e.g. as a
// recap (and add "@learning-material/session-1": "workspace:*" to package.json):
// import { presentation as session1 } from '@learning-material/session-1/slides';
// ...takeSlides(session1, ['Take home'], 0)
// A slide of your own that reads data is a component, so it can use hooks (useChapData, useDataset, useCaseSeries).
// Text is translated: write it as i18n.t('…') where it is shown, and as N_('…') where it is set when the module loads
// (titles, parts, constants), then show it with i18n.t(value). A sentence with bold words in it stays one text:
// rich(i18n.t('Read the <strong>bands</strong>.')). pnpm i18n extracts it for the translators (AGENTS.md).

const TITLE = N_('__TITLE__');
const LABEL = N_('__LABEL__');
const SUMMARY = N_('__SUMMARY__');
const PARTS = [N_('Part one'), N_('Part two')];

export const presentation: Presentation = {
    slug: '__SLUG__',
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
            title: N_('What you will be able to do'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Today')} title={i18n.t('By the end of this session you can…')} />
                    <Goals items={[i18n.t('First learning goal.'), i18n.t('Second learning goal.'), i18n.t('Third learning goal.')]} />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} question={i18n.t('The question this part answers?')} />,
        },
        {
            title: N_('Two ideas'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Two ideas')} lede={i18n.t('One sentence that frames the slide.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('First idea')}><p>{i18n.t('Explain it in plain words.')}</p></Card>
                        <Card title={i18n.t('Second idea')}><p>{i18n.t('Explain it in plain words.')}</p></Card>
                    </Cards>
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} question={i18n.t('The question this part answers?')} />,
        },
        ...reuseSlides([latestForecast], 1),
        {
            title: N_('Quick check'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('A question for the room')} />
                    <Quiz
                        question={i18n.t('Which answer is right?')}
                        options={[
                            { label: i18n.t('This one'), correct: true, explanation: i18n.t('Why it is right.') },
                            { label: i18n.t('That one'), explanation: i18n.t('Why it is not.') },
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways items={[i18n.t('First point to remember.'), i18n.t('Second point to remember.')]} />
                </>
            ),
        },
    ],
};
