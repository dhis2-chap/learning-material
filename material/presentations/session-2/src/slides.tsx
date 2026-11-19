import './slides/choosingGoals.css';
import { Callout, Goals, Heading, LiveLeaderboard, LivePoll, Note, SectionSlide, takeSlides, TitleSlide, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { modelCapacity, presentation as session1 } from '@learning-material/session-1/slides';
import { CHOOSING_QUESTIONS, FEEDBACK_QUESTIONS, RECAP_QUESTIONS } from './questions';
import { baselineReminder } from './slides/baselineReminder';
import { benchmarkingSummary } from './slides/benchmarkingSummary';
import { flowGoals } from './slides/choosingGoals';
import { compareMetrics } from './slides/compareMetrics';
import { coverage } from './slides/coverage';
import { crps } from './slides/crps';
import { dataLeakage } from './slides/dataLeakage';
import { feedback } from './slides/feedback';
import { leaveOneOut, leaveOneOutDemo } from './slides/leaveOneOut';
import { logScale } from './slides/logScale';
import { maeByHand } from './slides/maeByHand';
import { modelsAgainstBaseline } from './slides/modelsAgainstBaseline';
import { modelTerms } from './slides/modelTerms';
import { moreModels } from './slides/moreModels';
import { plotOrMetric } from './slides/plotOrMetric';
import { readingBands } from './slides/readingBands';
import { sameMisses } from './slides/sameMisses';
import { trainValidationTest } from './slides/trainValidationTest';
import { usualFlow } from './slides/usualFlow';
import { whenRisky } from './slides/whenRisky';
import { metricFavourites, windowFavourites } from './slides/whereMetricsDiffer';
import { modelPoolExperiment, modelPoolMeans } from './slides/modelPool';
import { winnerExperiment, winnerGainScatter, winnerNextYear } from './slides/winnerNextYear';

// SKELETON. Every slide has its title and a placeholder saying what goes there, taken from the team's planning notes
// for Session 2. Nothing is written yet. Replace a slide's placeholder when it gets its content.

const TITLE = 'Evaluating models';
const LABEL = 'Session 2';
const SUMMARY = 'How to evaluate several models, finding the "best" one, and what can go wrong when evaluating multiple models.';

export const PARTS = ['A closer look at evaluation', 'Choosing a model', 'What can go wrong'];

type Slide = Presentation['slides'][number];

/** A slide that is not written yet: its title and what it should show. */
const placeholder = (title: string, part: number, what: string, kicker?: string): Slide => ({
    title,
    part,
    content: () => (
        <>
            <Heading kicker={kicker} title={title} />
            <Note>Placeholder: {what}</Note>
        </>
    ),
});

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** One question per slide, answered on phones through the QR code; the totals update as people answer. */
const quizSlides = (part: number, kicker: string, questions: QuizQuestion[]): Slide[] =>
    questions.map((question, index) => ({
        title: `${kicker}: question ${index + 1}`,
        part,
        live: [question],
        content: () => (
            <>
                <Heading kicker="Check" title={`${kicker}: question ${index + 1} of ${questions.length}`} />
                <LivePoll question={question} />
            </>
        ),
    }));

/**
 * Slides taken out of the session, kept for an extra-material set for those who want to go deeper. That set
 * (session-2-extra) is not ready and was taken off the site on 2026-11-19; it is in the git history. They read this presentation's saved backtest (`metricScores` in chap-data.ts). `sameMisses` is a try at
 * saying the same as `windowFavourites` with one plot.
 */
export const extraMetricSlides: Slide[] = [metricFavourites, windowFavourites, sameMisses];

/** Session 1's model capacity demo, shown again in the recap under the name of what it demonstrates. */
const overfitting: Slide = modelCapacity({
    title: 'Overfitting',
    kicker: 'From last week',
    heading: 'Overfitting',
    lede: 'A model that uses more past months fits the training years better and better. Its forecasts for the year it never saw first get better, then worse.',
    note: 'The demo from Session 1: a small model made for teaching, not one of Chap’s',
});

/**
 * The slides on data leakage, taken out of the session (too advanced and too much for one session) and kept for the
 * extra material: data leakage as a picture, leave-one-out cross-validation as a picture, and the overfitting demo with
 * a number per year and later months in the training data.
 */
export const extraLeakageSlides: Slide[] = [dataLeakage, leaveOneOut, leaveOneOutDemo];

export const presentation: Presentation = {
    slug: 'session-2',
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
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Today" title="By the end of this session you will…" />
                    <Goals
                        step={step}
                        items={[
                            <>Have a deeper understanding of metrics used in Chap, and how metrics from two models can be compared against each other.</>,
                            <>Have a better understanding of the process of finding "the best" configured model among a set of configured models (evaluating multiple models).</>,
                            <>Understand the dangers involved when evaluating many models, and that the best model may look better than it really is.</>,
                        ]}
                    />
                    <div className={step < 3 ? 'choosing-callout reveal-hidden' : 'choosing-callout'} aria-hidden={step < 3 || undefined}>
                        <Callout>
                            <p>Some of the concepts today are complicated. You are not expected to understand everything right away. Go back to the slides you are unsure about afterwards.</p>
                        </Callout>
                    </div>
                </>
            ),
        },
        // The same join slide as Session 1: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: recap, built from what participants asked us to explain better ------------------------------------
        section(0, 'What should we explain better from last week?'),
        feedback,
        modelTerms,
        readingBands,
        maeByHand,
        crps,
        coverage,
        logScale,
        plotOrMetric,
        baselineReminder,
        compareMetrics,
        overfitting,
        // 'Data leakage' is kept for the extra material (`extraLeakageSlides`), not here.
        ...quizSlides(0, 'Recap', RECAP_QUESTIONS),

        // Part 2: the flow for choosing a model ----------------------------------------------------------------------
        section(1, 'How do you find the best model?'),
        usualFlow,
        modelsAgainstBaseline,
        flowGoals,

        // Part 3: what can go wrong when you try many models ---------------------------------------------------------
        section(2, 'What happens when you try many models?'),
        trainValidationTest,
        winnerExperiment,
        winnerNextYear,
        winnerGainScatter,
        // `modelPool` ('More models in the evaluation', the box plots) is kept in modelPool.tsx but not shown.
        modelPoolExperiment,
        modelPoolMeans,
        moreModels,
        whenRisky,
        benchmarkingSummary,
        ...quizSlides(2, 'Choosing a model', CHOOSING_QUESTIONS),
        {
            title: 'Leaderboard',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Check" title="Leaderboard" />
                    <LiveLeaderboard />
                </>
            ),
        },

        // Close ------------------------------------------------------------------------------------------------------
        ...FEEDBACK_QUESTIONS.map((question, index): Slide => ({
            title: `Your feedback ${index + 1}`,
            part: 2,
            live: [question],
            content: () => (
                <>
                    <Heading kicker="Your feedback" title={`Before you go: ${index + 1} of ${FEEDBACK_QUESTIONS.length}`} />
                    <LivePoll question={question} />
                </>
            ),
        })),
        placeholder('Discuss and next steps', 2, 'discussion questions, the practice set, and what comes next week.', 'Your turn'),
    ],
};
