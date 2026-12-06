import { Goals, Heading, i18n, LiveLeaderboard, LivePoll, N_, SectionSlide, takeSlides, TitleSlide, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as bbcCv } from '@learning-material/selection-bias-bbc-cv/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { CRPS_QUESTIONS, FEEDBACK_QUESTIONS, SELECTION_BIAS_QUESTIONS } from './questions';
import { bbcCvIntro } from './slides/bbcCvIntro';
import { bestPracticePath, evaluationData } from './slides/bestPractice';
import { certaintyQuiz, tooCertainTooUncertain } from './slides/certainty';
import { differentPicks, sameMedianExample } from './slides/crpsExamples';
import { crpsToKnow } from './slides/crpsToKnow';
import { evaluationToday } from './slides/evaluationToday';
import { recapTopics } from './slides/recapTopics';
import { selectionBiasEvaluation, selectionBiasRough } from './slides/selectionBias';
import { selectionBiasDefinition } from './slides/selectionBiasDefinition';
import { sessionSummary } from './slides/summary';
import { shiftPoolMeans } from './slides/shiftPool';
import { separateTestSet } from './slides/testSet';
import { whyTooOptimistic } from './slides/whyTooOptimistic';

// Session 3 of the webinar series, built from the team's planning notes for it. Each slide is in its own file under
// ./slides: the opening, the recap of CRPS, too certain and too uncertain, then selection bias, how it is estimated, and
// the best-practice path for an evaluation.

const TITLE = N_('Going deeper into evaluations');
const LABEL = N_('Session 3');
const SUMMARY = N_('Selection bias: why the best of many models looks better than it is, and what to do about it');

export const PARTS = [N_('Recap of last week'), N_('Selection bias when evaluating models')];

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
                <Heading
                    kicker={i18n.t('Check')}
                    title={questions.length > 1 ? i18n.t('{{kicker}}: question {{number}} of {{total}}', { kicker: i18n.t(kicker), number: index + 1, total: questions.length }) : i18n.t(kicker)}
                />
                <LivePoll question={question} />
            </>
        ),
    }));

export const presentation: Presentation = {
    slug: 'session-3',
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
                            i18n.t('Know what CRPS looks at, and what it means that a model is too certain or too uncertain.'),
                            i18n.t('Be able to explain selection bias: why the best of many models looks better than it is.'),
                            i18n.t('Know that the selection bias can be estimated from the evaluation you already have.'),
                            i18n.t('Know the steps of a good evaluation, from picking configured models to checking the best one against the baseline model.'),
                        ]}
                    />
                </>
            ),
        },
        // The same join slide as Session 1: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: recap, starting with what participants asked us to go through again --------------------------------
        section(0, N_('Metrics and model evaluation')),
        recapTopics,
        crpsToKnow,
        // Two invented examples. `sameMedian` (./slides/sameMedian.tsx: four configured models on Chap master with the same
        // median and different bands) says the same as the first with Chap data; it is kept but not shown.
        sameMedianExample,
        differentPicks,
        ...quizSlides(0, 'CRPS', CRPS_QUESTIONS),
        // What we mean by too certain and too uncertain: count the weeks inside the band, and coverage.
        tooCertainTooUncertain,
        ...certaintyQuiz,

        // Part 2: finding the best model, and how to know that it is good enough ------------------------------------
        section(1, N_('How do you know that the model you picked is good enough, and how good is it?')),
        // What we want from the flow for choosing a model, from Session 2.
        ...takeSlides(session2, ['What we want when we choose a model'], 1),
        // Training, validation and test, as it opened this part in Session 2 (a made-up district, see `custom-data`).
        ...takeSlides(session2, ['Training, validation and test'], 1),
        // The two experiments from Session 2, shown again as they were: the best of 21 models one year later, and what
        // happens to the pick and its score with more models in the evaluation.
        ...takeSlides(session2, [
            'An experiment with 21 different models',
            'The best model, one year later',
            'Every year’s winner, the year after',
            'An experiment with more models in the evaluation',
            'One round of the experiment',
            'More models: the validation year and the next, on average',
        ], 1),
        // The same means with the 20 shifted baseline models as the other models (./slides/shiftPool.tsx).
        shiftPoolMeans,
        // What the experiments showed, in three points, then why an estimate of the selection bias is what we want next.
        ...takeSlides(session2, ['Three things happen as you try more models'], 1),
        whyTooOptimistic,
        selectionBiasDefinition,
        // Chap can estimate how much the score flatters the picked model (the change is in review, chap-core#939).
        // The obvious way first (a separate test set, and what it costs). Then how Chap estimates it from the scores
        // the evaluation already has, with four slides from the method note on BBC-CV (made-up scores, see
        // `custom-data`): the evaluation as a table of scores, one draw of months, the pick on them, and many draws.
        // Then an evaluation with the estimate as the Modeling app will show it, how to get it, and how rough it is.
        separateTestSet,
        // How an evaluation in Chap picks a model today: one row per split point, what each is trained and scored on.
        evaluationToday,
        // The method by name, its source, and that it is one way among several.
        bbcCvIntro,
        ...takeSlides(bbcCv, [
            'An evaluation is a table of scores',
            'Draw months at random',
            'Pick again on the drawn months',
            'Repeat the draw many times',
        ], 1),
        // Kept but not shown, from the method Chap used first (windows of split points and a fitted line): the last
        // three slides in ./slides/evaluationToday.tsx, and in ./slides/selectionBias.tsx `selectionBiasHow`,
        // `selectionBiasWindowSize`, `selectionBiasEvaluationWithPlots`, `selectionBiasShifts` and
        // `selectionBiasShiftsOnly`.
        selectionBiasEvaluation,
        selectionBiasRough,
        ...quizSlides(1, N_('Selection bias'), SELECTION_BIAS_QUESTIONS),
        // What the three sessions add up to: the path through an evaluation, and how much data it needs.
        bestPracticePath,
        evaluationData,

        // Close: what to remember from part 2, the leaderboard, then the same two feedback questions as Session 2.
        sessionSummary,
        // The scores of the quizzes of both parts, before the feedback questions.
        {
            title: N_('Leaderboard'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Leaderboard')} />
                    <LiveLeaderboard />
                </>
            ),
        },
        ...FEEDBACK_QUESTIONS.map((question, index): Slide => ({
            title: `Your feedback ${index + 1}`,
            part: 1,
            live: [question],
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('Before you go: {{number}} of {{total}}', { number: index + 1, total: FEEDBACK_QUESTIONS.length })} />
                    <LivePoll question={question} />
                </>
            ),
        })),
    ],
};
