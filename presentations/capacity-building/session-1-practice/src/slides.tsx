import { Heading, MyAnswersSummary, OpenQuestion, Quiz, SectionSlide, SessionCode, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BacktestView, BaselineExplorer, TemplatePlayground } from '@learning-material/teaching';
import { ALL_QUESTIONS, OPEN_QUESTION, QUESTIONS } from './questions';

const data = SYNTHETIC_DISTRICT;
export const PARTS = ['Configure a model', 'The four baselines', 'Test a baseline'];

const Section = ({ part, title, question }: { part: number; title: string; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={title} question={question} />
);

const questionSlide = (part: number, title: string, question: QuizQuestion) => ({
    title,
    part,
    content: () => (
        <>
            <Heading kicker="Question" title={title} />
            <Quiz {...question} />
        </>
    ),
});

export const presentation: Presentation = {
    slug: 'session-1-practice',
    label: 'Session 1 · Practice',
    title: 'Practise what you saw',
    parts: PARTS,
    slides: [
        {
            title: 'Practise what you saw',
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">Capacity building · Session 1 · Practice</p>
                    <h1>Practise what you saw</h1>
                    <p className="title-lede">Try the tools from Session 1 yourself, then answer a few questions. About 20 minutes.</p>
                    <ol className="title-parts">
                        {PARTS.map((part, index) => (
                            <li key={part}><span>{index + 1}</span>{part}</li>
                        ))}
                    </ol>
                </div>
            ),
        },
        {
            title: 'Before you start',
            notes: 'Hand out a session code per workshop, e.g. MW-2026-11, or share the link with ?session=MW-2026-11 at the end. Results are on the Quiz results page for trainers.',
            content: () => (
                <>
                    <Heading kicker="Before you start" title="Your answers help us teach better" />
                    <div className="cards cards-2">
                        <div className="card">
                            <h3>What we save</h3>
                            <p>
                                Each answer you pick, including wrong ones, and what you write in the last question. Nothing about you: no name,
                                no email. Your browser gets a random number, so we can tell answers apart.
                            </p>
                        </div>
                        <div className="card">
                            <h3>Why</h3>
                            <p>
                                To see which ideas are hard to grasp, so we can explain them better next time. Wrong answers are the most useful
                                to us. Do not look up the answers first.
                            </p>
                        </div>
                    </div>
                    <SessionCode />
                    <p className="note">
                        Every number comes from one made-up district, <strong>{data.name}</strong>, with six years of monthly cases. Do not
                        write names or private details in your answers.
                    </p>
                </>
            ),
        },
        {
            title: 'Part 1: Configure a model',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title="Configure a model" question="Make the choices in a modeling package and see what you get." />,
        },
        {
            title: 'Try it: configure a model',
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="Configure a model"
                        lede="Pick a modeling package (Chap still calls it a template), change the choices, and watch the configured model's name change. Save two different ones."
                    />
                    <TemplatePlayground />
                </>
            ),
        },
        questionSlide(0, 'Package or configured?', QUESTIONS.packageOrConfigured),
        questionSlide(0, 'How many configured models?', QUESTIONS.howManyConfigured),
        questionSlide(0, 'Was it trained?', QUESTIONS.trainedBefore),
        {
            title: 'Part 2: The four baselines',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title="The four baselines" question="How does each simple rule forecast?" />,
        },
        {
            title: 'Try it: the four baselines',
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="Explore the four baselines"
                        lede="Pick each one in turn. Orange is what was reported, blue the most likely value, and the shaded bands how unsure it is."
                    />
                    <BaselineExplorer data={data} />
                </>
            ),
        },
        questionSlide(1, 'Which baseline notices?', QUESTIONS.whichNotices),
        questionSlide(1, 'Which baseline ignores the season?', QUESTIONS.noSeason),
        questionSlide(1, 'Does the model beat the baseline?', QUESTIONS.beatTheBaseline),
        {
            title: 'Part 3: Test a baseline',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title="Test a baseline" question="How close was each rule, and was it honest about how unsure it was?" />,
        },
        questionSlide(2, 'What can the model see?', QUESTIONS.whatModelSees),
        {
            title: 'Try it: test a baseline',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="Test the baselines yourself"
                        lede="Switch the year and the baseline. Which one is closest in the normal year? In the outbreak year?"
                    />
                    <BacktestView data={data} />
                </>
            ),
        },
        questionSlide(2, 'Which baseline won the outbreak year?', QUESTIONS.outbreakYear),
        questionSlide(2, 'A narrow band', QUESTIONS.narrowBand),
        {
            title: 'What was unclear?',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Last question" title="Tell us what was hard" />
                    <OpenQuestion
                        id={OPEN_QUESTION.id}
                        question={OPEN_QUESTION.question}
                        help="Optional. A word or a sentence is enough. Do not write names or private details."
                    />
                </>
            ),
        },
        {
            title: 'Your answers',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Done" title="Your answers" lede="Thank you. Here is how you did, with the explanation for each question." />
                    <MyAnswersSummary questions={ALL_QUESTIONS} />
                </>
            ),
        },
    ],
};
