import './slides/choosingGoals.css';
import { Callout, Goals, Heading, i18n, LiveLeaderboard, LivePoll, N_, SectionSlide, takeSlides, TitleSlide, type Presentation, type QuizQuestion } from '@learning-material/deck';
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
import { nextSteps } from './slides/nextSteps';
import { plotOrMetric } from './slides/plotOrMetric';
import { readingBands } from './slides/readingBands';
import { sameMisses } from './slides/sameMisses';
import { trainValidationTest } from './slides/trainValidationTest';
import { usualFlow } from './slides/usualFlow';
import { whenRisky } from './slides/whenRisky';
import { metricFavourites, windowFavourites } from './slides/whereMetricsDiffer';
import { modelPoolExperiment, modelPoolMeans, modelPoolRound } from './slides/modelPool';
import { winnerExperiment, winnerGainScatter, winnerNextYear } from './slides/winnerNextYear';

// Session 2 of the webinar series, built from the team's planning notes for it. Each slide is in its own file under
// ./slides.

const TITLE = N_('Evaluating models');
const LABEL = N_('Session 2');
const SUMMARY = N_('How to evaluate several models, finding the "best" one, and what can go wrong when evaluating multiple models.');

export const PARTS = [N_('A closer look at evaluation'), N_('Choosing a model'), N_('What can go wrong')];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={i18n.t(question)} />,
});

/** One question per slide, answered on phones through the QR code; the totals update as people answer. */
const quizSlides = (part: number, kicker: string, questions: QuizQuestion[]): Slide[] =>
    questions.map((question, index) => ({
        title: `${kicker}: question ${index + 1}`,
        part,
        live: [question],
        content: () => (
            <>
                <Heading kicker={i18n.t('Check')} title={i18n.t('{{kicker}}: question {{number}} of {{total}}', { kicker: i18n.t(kicker), number: index + 1, total: questions.length })} />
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
    title: N_('Overfitting'),
    kicker: N_('From last week'),
    heading: N_('Overfitting'),
    lede: N_('A model that uses more past months fits the training years better and better. Its forecasts for the year it never saw first get better, then worse.'),
    note: N_('The demo from Session 1: a small model made for teaching, not one of Chap’s'),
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
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: N_('What you will be able to do'),
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Today')} title={i18n.t('By the end of this session you will…')} />
                    <Goals
                        step={step}
                        items={[
                            i18n.t('Have a deeper understanding of metrics used in Chap, and how metrics from two models can be compared against each other.'),
                            i18n.t('Have a better understanding of the process of finding "the best" configured model among a set of configured models (evaluating multiple models).'),
                            i18n.t('Understand the dangers involved when evaluating many models, and that the best model may look better than it really is.'),
                        ]}
                    />
                    <div className={step < 3 ? 'choosing-callout reveal-hidden' : 'choosing-callout'} aria-hidden={step < 3 || undefined}>
                        <Callout>
                            <p>{i18n.t('Some of the concepts today are complicated. You are not expected to understand everything right away. Go back to the slides you are unsure about afterwards.')}</p>
                        </Callout>
                    </div>
                </>
            ),
        },
        // The same join slide as Session 1: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: recap, built from what participants asked us to explain better ------------------------------------
        section(0, N_('What should we explain better from last week?')),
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
        ...quizSlides(0, N_('Recap'), RECAP_QUESTIONS),

        // Part 2: the flow for choosing a model ----------------------------------------------------------------------
        section(1, N_('How do you find the best model?')),
        usualFlow,
        modelsAgainstBaseline,
        flowGoals,

        // Part 3: what can go wrong when you try many models ---------------------------------------------------------
        section(2, N_('What happens when you try many models?')),
        trainValidationTest,
        winnerExperiment,
        winnerNextYear,
        winnerGainScatter,
        // `modelPool` ('More models in the evaluation', the box plots) is kept in modelPool.tsx but not shown.
        modelPoolExperiment,
        modelPoolRound,
        modelPoolMeans,
        moreModels,
        whenRisky,
        benchmarkingSummary,
        ...quizSlides(2, N_('Choosing a model'), CHOOSING_QUESTIONS),
        {
            title: N_('Leaderboard'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Check')} title={i18n.t('Leaderboard')} />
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
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('Before you go: {{number}} of {{total}}', { number: index + 1, total: FEEDBACK_QUESTIONS.length })} />
                    <LivePoll question={question} />
                </>
            ),
        })),
        nextSteps,
    ],
};
