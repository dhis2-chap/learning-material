import { Goals, Heading, Note, SectionSlide, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { modelCapacity, presentation as session1 } from '@learning-material/session-1/slides';
import { baselineReminder } from './slides/baselineReminder';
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
import { rankingCertainty, yearsAndRegions } from './slides/rankingChecks';
import { sameMisses } from './slides/sameMisses';
import { usualFlow } from './slides/usualFlow';
import { metricFavourites, windowFavourites } from './slides/whereMetricsDiffer';
import { modelPool } from './slides/modelPool';
import { winnerExperiment, winnerGainScatter, winnerNextYear } from './slides/winnerNextYear';

// SKELETON. Every slide has its title and a placeholder saying what goes there, taken from the team's planning notes
// for Session 2. Nothing is written yet. Replace a slide's placeholder when it gets its content.

const TITLE = 'Comparing models';
const LABEL = 'Session 2';
const SUMMARY = 'How to evaluate several models, pick one, and what can go wrong when you try many.';

export const PARTS = ['A closer look at evaluation', 'Choosing a model', 'What can go wrong', 'What you can do about it'];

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

/**
 * Slides taken out of the session for now and shown in the practice set (session-2-practice) instead. They read this
 * presentation's saved backtest (`metricScores` in chap-data.ts). `sameMisses` is a try at saying the same as
 * `windowFavourites` with one plot.
 */
export const practiceSlides: Slide[] = [metricFavourites, windowFavourites, sameMisses];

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
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="Today" title="By the end of this session you will…" />
                    <Goals
                        step={step}
                        items={[
                            <>Have a deeper understanding of metrics used in Chap, and how metrics from two models can be compared against each other.</>,
                            <>Have a better understanding about the process for finding "the best" configured model among a set of configured models (evaluating multiple models).</>,
                            <>Understand the dangers involved when evaluating many models, and that the best model may look better than it really is.</>,
                        ]}
                    />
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
        // Session 1's model capacity demo, shown again under the name of what it demonstrates.
        modelCapacity({
            title: 'Overfitting',
            kicker: 'From last week',
            heading: 'Overfitting',
            lede: 'A model that uses more past months fits the training years better and better. Its forecasts for the year it never saw first get better, then worse.',
            note: 'The demo from Session 1: a small model made for teaching, not one of Chap’s',
        }),
        dataLeakage,
        leaveOneOut,
        leaveOneOutDemo,
        placeholder('Recap: questions', 0, 'live quiz questions on the recap.', 'Check'),

        // Part 2: the flow for choosing a model ----------------------------------------------------------------------
        section(1, 'How do you find the best model?'),
        usualFlow,
        modelsAgainstBaseline,
        flowGoals,

        // Part 3: what can go wrong when you try many models ---------------------------------------------------------
        section(2, 'What happens when you try many models?'),
        winnerExperiment,
        winnerNextYear,
        winnerGainScatter,
        modelPool,
        moreModels,
        placeholder('When it gets risky', 2, 'most models are no better than the baseline, and you keep trying until one is. Less risky when many models look good, as long as you only try models you expect to do well and know that the score of the winner is too good.'),
        placeholder('What can go wrong: questions', 2, 'live quiz questions on part 3.', 'Check'),

        // Part 4: what you can do about it ---------------------------------------------------------------------------
        section(3, 'How can you trust the model you picked?'),
        placeholder('We have not solved this', 3, 'say openly that this is hard, and that these are the ideas we have.'),
        placeholder('Try fewer models', 3, 'the first thought, but it is not clear how few, or how bad many is.'),
        placeholder('Keep a test set aside', 3, 'with enough data, keep a period no model has seen, and run only the model you picked on it, once. That gives an honest score. Related to monitoring the model once it is in use.'),
        yearsAndRegions,
        rankingCertainty,
        placeholder('When no model beats the baseline', 3, 'use the baseline? Look for regions that make the results bad (without cherry-picking). With a separate test set, you can safely keep adjusting the model or data. Optional, if there is time.'),

        // Close ------------------------------------------------------------------------------------------------------
        placeholder('Take home', 3, 'three or four points to remember.', 'Summary'),
        placeholder('Your feedback', 3, 'the two feedback questions from Session 1: pace, and what to explain better.', 'Your feedback'),
        placeholder('Discuss and next steps', 3, 'discussion questions, the practice set, and what comes next week.', 'Your turn'),
    ],
};
