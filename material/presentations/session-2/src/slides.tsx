import { Goals, Heading, Note, SectionSlide, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';

// SKELETON. Every slide has its title and a placeholder saying what goes there, taken from the team's planning notes
// for Session 2. Nothing is written yet. Replace a slide's placeholder when it gets its content.

const TITLE = 'Comparing models';
const LABEL = 'Session 2';
const SUMMARY = 'How to evaluate several models, pick one, and what can go wrong when you try many.';

export const PARTS = ['Recap of last week', 'Choosing a model', 'What can go wrong', 'What you can do about it'];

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
                            <>Read the <strong>bands</strong> in an evaluation plot and the metrics <strong>MAE</strong>, <strong>CRPS</strong> and <strong>coverage</strong>, and know when to look at a plot and when at a metric.</>,
                            <>Know the usual steps for <strong>choosing a model</strong> among many, and what we want those steps to give us.</>,
                            <>Understand why <strong>trying many models</strong> makes the winner look better than it really is, and can make it seem to beat the baseline by chance.</>,
                            <>Know a few ways to check that the model you picked is <strong>really better</strong>, and what to do when no model beats the baseline.</>,
                        ]}
                    />
                </>
            ),
        },
        // The same join slide as Session 1: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: recap, built from what participants asked us to explain better ------------------------------------
        section(0, 'What should we explain better from last week?'),
        placeholder('What you asked us to explain better', 0, 'a short summary of the feedback from Session 1: metrics, the bands, plot or metric, overfitting, the model terms.'),
        placeholder('The model terms in one picture', 0, 'a diagram: modeling package → configured model → trained model → forecast.'),
        placeholder('Reading the bands', 0, 'one big evaluation plot to zoom into, with the real values as points, counting how many fall inside the band.'),
        placeholder('Working out MAE by hand', 0, 'one district, one forecast: the error for each period, then the average.'),
        placeholder('CRPS: MAE for a band', 0, 'the same example, now scoring the whole band instead of the middle line.'),
        placeholder('Coverage', 0, 'what the 10–90% band promises, and how often the real value falls inside it.'),
        placeholder('Why we use the log scale', 0, 'a small and a large district side by side.'),
        placeholder('What a plot shows and what a metric shows', 0, 'plots show where and when a model fails but cannot be compared as one number; metrics can. Use both: metrics to compare, plots to understand.'),
        placeholder('Baseline models: a reminder', 0, 'what a baseline model is, and why a model should beat it.'),
        placeholder('Overfitting', 0, 'the model capacity demo from Session 1: a good fit on the training years, bad forecasts for the new year.'),
        placeholder('Data leakage', 0, 'a model may only train on data from before what it is asked to forecast.'),
        placeholder('Glossary', 0, 'the terms from both sessions (model terms, baseline models, metrics), also published as its own page on the site.'),
        placeholder('Recap: questions', 0, 'live quiz questions on the recap.', 'Check'),

        // Part 2: the flow for choosing a model ----------------------------------------------------------------------
        section(1, 'How do you find the best model?'),
        placeholder('How people usually choose a model', 1, 'the steps: pick modeling packages → make configured models → evaluate them all → compute metrics → compare with the baselines → pick the top one.'),
        placeholder('What we want from it', 1, 'three goals: the model we pick beats the baseline, it is the best of those we tried, and we know how good it really is.'),
        placeholder('Choosing is also overfitting', 1, 'picking the winner on the same data is overfitting again, one level up from overfitting a single model.'),

        // Part 3: what can go wrong when you try many models ---------------------------------------------------------
        section(2, 'What happens when you try many models?'),
        placeholder('Demo: trying more and more models', 2, 'interactive simulation: many configured models with small random differences; increase the number of models and watch what happens.', 'Demo'),
        placeholder('Three things happen as you try more models', 2, 'the pick gets better; its score looks better than it really is; and the chance that it only looks better than the baseline goes up.'),
        placeholder('When it gets risky', 2, 'most models are no better than the baseline, and you keep trying until one is. Less risky when many models look good, as long as you only try models you expect to do well and know that the score of the winner is too good.'),
        placeholder('What can go wrong: questions', 2, 'live quiz questions on part 3.', 'Check'),

        // Part 4: what you can do about it ---------------------------------------------------------------------------
        section(3, 'How can you trust the model you picked?'),
        placeholder('We have not solved this', 3, 'say openly that this is hard, and that these are the ideas we have.'),
        placeholder('Try fewer models', 3, 'the first thought, but it is not clear how few, or how bad many is.'),
        placeholder('Keep a test set aside', 3, 'with enough data, keep a period no model has seen, and run only the model you picked on it, once. That gives an honest score. Related to monitoring the model once it is in use.'),
        placeholder('Check by year and by region', 3, 'a model that is better in most years and regions is a good sign. Beware of cherry-picking.'),
        placeholder('How sure are we of a ranking?', 3, 'uncertainty on metrics and rankings, for example by resampling regions and periods. An approach the team is looking at, not in Chap today.'),
        placeholder('When no model beats the baseline', 3, 'use the baseline? Look for regions that make the results bad (without cherry-picking). With a separate test set, you can safely keep adjusting the model or data. Optional, if there is time.'),

        // Close ------------------------------------------------------------------------------------------------------
        placeholder('Take home', 3, 'three or four points to remember.', 'Summary'),
        placeholder('Your feedback', 3, 'the two feedback questions from Session 1: pace, and what to explain better.', 'Your feedback'),
        placeholder('Discuss and next steps', 3, 'discussion questions, the practice set, and what comes next week.', 'Your turn'),
    ],
};
