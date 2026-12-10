import { Card, Cards, Heading, i18n, N_, OpenQuestion, Quiz, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { ALL_QUESTIONS, CLOSING_QUESTION, SECTIONS } from './questions';

// A quiz taken after the seminar on models and evaluation: a title, what is saved, each part with one slide per
// question (questions.ts), and a last question on what is still unclear. A question slide has its question as its title.

const TITLE = N_('Quiz after the seminar');
const LABEL = N_('After · Quiz');
const SUMMARY = N_('Eighteen multiple choice questions on baseline models, metrics, backtest parameters, models on little data and putting a model into routine use, to check what you take with you from the seminar.');
const PARTS = SECTIONS.map(section => section.title);

const number = (id: string) => ALL_QUESTIONS.findIndex(question => question.id === id) + 1;

export const presentation: Presentation = {
    slug: 'seminar-post-test',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('Seminar on models and evaluation · After · Quiz')} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('Before you start'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Before you start')} title={i18n.t('Your answers help us improve the seminar')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Why')}>
                            <p>{i18n.t('The questions are about what the seminar covered. Your answers show us what came across and what we should explain better. Answer from what you remember, without looking it up.')}</p>
                        </Card>
                        <Card title={i18n.t('What we save')}>
                            <p>{i18n.t('Each answer you pick, including wrong ones, and what you write. No name, no email. Your browser gets a random number, so we can tell answers apart.')}</p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        ...SECTIONS.flatMap((section, part) => [
            {
                title: section.title,
                kind: 'section' as const,
                part,
                content: () => <SectionSlide part={part} of={SECTIONS.length} title={i18n.t(section.title)} />,
            },
            ...section.questions.map(question => ({
                title: question.question,
                part,
                content: () => (
                    <>
                        <Heading kicker={i18n.t(section.title)} title={i18n.t('Question {{number}} of {{total}}', { number: number(question.id), total: ALL_QUESTIONS.length })} />
                        <Quiz {...question} />
                    </>
                ),
            })),
        ]),
        {
            title: CLOSING_QUESTION.question,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Last question')} title={i18n.t('What is still unclear')} />
                    <OpenQuestion {...CLOSING_QUESTION} />
                </>
            ),
        },
    ],
};
