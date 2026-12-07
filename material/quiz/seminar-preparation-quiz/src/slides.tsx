import { Card, Cards, Heading, i18n, N_, OpenQuestion, Quiz, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { ALL_QUESTIONS, CLOSING_QUESTION, OPEN_QUESTIONS, POLL_QUESTIONS, SECTIONS } from './questions';

// A quiz taken before the preparation sessions of the seminar on models and evaluation: a title, what is saved, four questions about
// the participant, each part with one slide per question (questions.ts), and a last question on their goal. A question slide has its question as its title.

const TITLE = N_('Quiz before the preparation sessions');
const LABEL = N_('Preparation · Quiz');
const SUMMARY = N_('Sixteen multiple choice questions on statistics and machine learning, mathematics, time series and computer science, to see what you know before the preparation sessions of the seminar.');
const PARTS = SECTIONS.map(section => section.title);
const PICK_MANY = N_('More than one answer is right. Pick one, then try the others.');

const number = (id: string) => ALL_QUESTIONS.findIndex(question => question.id === id) + 1;

export const presentation: Presentation = {
    slug: 'seminar-preparation-quiz',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('Seminar on models and evaluation · Preparation · Quiz')} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('Before you start'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Before you start')} title={i18n.t('Your answers help us prepare the sessions')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Why')}>
                            <p>{i18n.t('The questions are about ideas the preparation sessions build on. Your answers show us what to spend more time on. Wrong answers are the most useful to us, so do not look the answers up first.')}</p>
                        </Card>
                        <Card title={i18n.t('What we save')}>
                            <p>{i18n.t('Each answer you pick, including wrong ones, and what you write. No name, no email. Your browser gets a random number, so we can tell answers apart.')}</p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        ...OPEN_QUESTIONS.map(({ id, question, heading, help }) => ({
            title: question,
            content: () => (
                <>
                    <Heading kicker={i18n.t('About you')} title={i18n.t(heading)} />
                    <OpenQuestion id={id} question={question} help={help} />
                </>
            ),
        })),
        ...POLL_QUESTIONS.map(({ heading, ...question }) => ({
            title: question.question,
            content: () => (
                <>
                    <Heading kicker={i18n.t('About you')} title={i18n.t(heading)} />
                    <Quiz {...question} prompt={i18n.t('Pick an answer.')} />
                </>
            ),
        })),
        ...SECTIONS.flatMap((section, part) => [
            {
                title: section.title,
                kind: 'section' as const,
                part,
                content: () => <SectionSlide part={part} of={SECTIONS.length} title={i18n.t(section.title)} />,
            },
            ...section.questions.map(({ many, ...question }) => ({
                title: question.question,
                part,
                content: () => (
                    <>
                        <Heading kicker={i18n.t(section.title)} title={i18n.t('Question {{number}} of {{total}}', { number: number(question.id), total: ALL_QUESTIONS.length })} />
                        <Quiz {...question} prompt={many ? i18n.t(PICK_MANY) : undefined} />
                    </>
                ),
            })),
        ]),
        {
            title: CLOSING_QUESTION.question,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Last question')} title={i18n.t('Your goal')} />
                    <OpenQuestion {...CLOSING_QUESTION} />
                </>
            ),
        },
    ],
};
