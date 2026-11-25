import { Heading, MyAnswersSummary, Note, OpenQuestion, Quiz, SectionSlide, SessionCode, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BacktestGallery, HowRulesPredict, HowSamplesAreMade, MetricPlayground, ModelStages } from '@learning-material/teaching';
import { ALL_QUESTIONS, OPEN_QUESTION, QUESTIONS } from './questions';

const data = SYNTHETIC_DISTRICT;
/** The same three parts as Session 1, with the same tools to click through. */
export const PARTS = ['What is a model?', 'Baseline models', 'Metrics'];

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

/**
 * The self-paced follow-up to Session 1: the deck's demos to try alone, with a question after each. Answers are
 * saved under the question ids when a session code is set.
 */
export const presentation: Presentation = {
    slug: 'session-1-practice',
    label: 'Session 1 · Practice',
    title: 'Practice after the session',
    parts: PARTS,
    slides: [
        {
            title: 'Practice after the session',
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">Session 1 · Practice</p>
                    <h1>Practice after the session</h1>
                    <p className="title-lede">The demos from Session 1, for you to try alone, with a question after each. About 20 minutes.</p>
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

        // Part 1: what is a model? ------------------------------------------------------------------------------
        {
            title: 'Part 1: What is a model?',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title="What is a model?" question="A modeling package becomes a configured model, then a trained model. Which is which?" />,
        },
        {
            title: 'Try it: from package to forecast',
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="From package to forecast"
                        lede="Pick each package in turn. On the regression package, change the covariates and the penalty, and watch the configured model’s name follow."
                    />
                    <ModelStages />
                </>
            ),
        },
        questionSlide(0, 'Package or configured?', QUESTIONS.packageOrConfigured),
        questionSlide(0, 'How many configured models?', QUESTIONS.howManyConfigured),
        questionSlide(0, 'Trained without pressing train', QUESTIONS.trainedInsidePredict),

        {
            title: 'Try it: good and bad forecasts',
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="Good and bad forecasts in a backtest"
                        lede="Each panel is a forecast tested on months the model never saw. Read the line and the band together: close, and honest about how unsure it is."
                    />
                    <BacktestGallery data={data} chartHeight={300} />
                </>
            ),
        },
        questionSlide(0, 'What can the model see?', QUESTIONS.whatModelSees),
        questionSlide(0, 'A narrow band', QUESTIONS.narrowBand),

        // Part 2: baseline models -------------------------------------------------------------------------------
        {
            title: 'Part 2: Baseline models',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title="Baseline models" question="What would a sensible person guess, with only past case numbers?" />,
        },
        {
            title: 'Try it: how the four rules predict',
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="How do the four baselines predict?"
                        lede="Pick a rule and a month. Which rules start from the latest month, and which look only at earlier years? The numbers are the district’s own."
                    />
                    <HowRulesPredict data={data} />
                </>
            ),
        },
        questionSlide(1, 'Which baselines follow the latest month?', QUESTIONS.followsLatestMonth),
        questionSlide(1, 'A flat line at the usual level', QUESTIONS.flatAtUsualLevel),
        {
            title: 'Try it: a baseline still gives a band',
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="A baseline still has to give a band"
                        lede="Chap wants a band, not one number. Step through how seasonal shift persistence turns the last month into 100 samples."
                    />
                    <HowSamplesAreMade data={data} />
                </>
            ),
        },
        questionSlide(1, 'Why a band?', QUESTIONS.baselineBand),
        questionSlide(1, 'Baseline or comparison model?', QUESTIONS.comparisonModel),
        // Part 3: metrics ---------------------------------------------------------------------------------------
        {
            title: 'Part 3: Metrics',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title="Metrics" question="One number for how the forecasts compared with what really happened." />,
        },
        {
            title: 'Try it: MAE',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="MAE: how far off was the middle line?"
                        lede="One month, one forecast. Drag the real value, then change the band width. Does the band change MAE?"
                    />
                    <MetricPlayground metric="mae" />
                </>
            ),
        },
        questionSlide(2, 'Why metrics at all?', QUESTIONS.whyMetrics),
        {
            title: 'Try it: CRPS',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Try it"
                        title="CRPS: how good was the whole forecast?"
                        lede="Now all the predicted values count, not only the middle line. Make the band narrow with the real value far away, then wide. Being sure pays off only when you are right."
                    />
                    <MetricPlayground metric="crps_log1p" />
                    <Note>Chap computes CRPS on log(1 + cases), so a large district does not drown out a small one. The score has no unit: read it against the baseline’s score.</Note>
                </>
            ),
        },
        questionSlide(2, 'Which metric sees the band?', QUESTIONS.bandMetric),
        questionSlide(2, 'Reading the skill ratio', QUESTIONS.skillRatio),

        // Close -------------------------------------------------------------------------------------------------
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
