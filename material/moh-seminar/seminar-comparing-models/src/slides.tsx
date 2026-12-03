import './specification.css';
import { Callout, Goals, Heading, Points, Quiz, SectionSlide, takeSlides, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { specificationGives, specificationHolds } from './specification';

// Part 4 of the seminar on models and evaluation: baseline models, then what changes when many models are evaluated.
// Most slides are taken from the webinar sessions (Session 1 for the baseline models, Session 2 for comparing with a
// baseline model and for the experiment with 21 models). Written here: reading a comparison with the baseline, the
// evaluation specification (./specification.tsx), trying many models as many chances to be lucky, what to do about
// it, the two quick checks and the two closing slides.

const TITLE = 'Baseline models and comparing many models';
const LABEL = 'Part 4';
const SUMMARY = 'What a baseline model is, how to tell whether a model is better than it, and what to watch for when evaluating many models.';
const PARTS = ['Baseline models', 'Evaluating many models'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** Classes and aria for a part of the slide that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

// How to read "better than the baseline model". The second and fourth points are the team's positions: a model that
// does not beat the baseline models should not go into use, and what is good enough depends on the decision and the
// place.
const READING_TITLE = 'Better or worse than the baseline model';
const READING = [
    <><strong>Say which baseline model, which metric and which data.</strong> “20% better” means nothing without them.</>,
    <><strong>Worse than, or the same as, the baseline model:</strong> the model is not worth its extra data and effort. It should not go into a prediction setup.</>,
    <><strong>A little better:</strong> it may have been lucky on these periods. Look at the evaluation plots, and at more than one metric.</>,
    <><strong>Clearly better:</strong> whether that is good enough depends on the decision the forecast is for, and on the place.</>,
];

const reading: Slide = {
    title: READING_TITLE,
    part: 0,
    steps: READING.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={READING_TITLE} lede="What to do with the comparison once you have it." />
            <Points step={step} items={READING} />
        </>
    ),
};

// The outline's "multiple hypothesis testing", in plain words, tied to the team's name for the result. Session 3's
// 'What we mean by selection bias' has the same definition.
const CHANCES_TITLE = 'Every model you add is one more chance to be lucky';
const CHANCES = [
    <><strong>A score is partly how good the model is, and partly luck.</strong> The periods in the evaluation happened to suit some models better than others.</>,
    <><strong>One model, one comparison:</strong> luck alone seldom puts it clearly ahead of the baseline model.</>,
    <><strong>Many models, many comparisons:</strong> the more there are, the more likely that one of them is ahead by luck. That is the one you pick.</>,
    <><strong>We call the result selection bias:</strong> how much better the model you picked looks in the evaluation than it can be expected to do on new data.</>,
];

const chances: Slide = {
    title: CHANCES_TITLE,
    part: 1,
    steps: CHANCES.length,
    content: ({ step }) => (
        <>
            <Heading title={CHANCES_TITLE} lede="Why the winner of the experiment did not stay the winner." />
            <Points step={step} items={CHANCES} />
            <div {...reveal('spec-callout', step < CHANCES.length)}>
                <Callout>In statistics this is known as the problem of multiple comparisons, or multiple testing.</Callout>
            </div>
        </>
    ),
};

// What to do about it. The estimate of the selection bias is in chap-core's code (chap_core/services/
// selection_bias_service.py, a bootstrap over the split points, on master) but in no released version as of
// 2026-12-02, so the slide says only that it is on its way.
const DO_TITLE = 'What to do when you evaluate many models';
const DO = [
    <><strong>Decide which configured models to try before you look at any score.</strong> A few that you expect to do well, not every one you can make.</>,
    <><strong>Evaluate them under one evaluation specification,</strong> with the baseline models.</>,
    <><strong>Read the best score as too optimistic.</strong> The more models and the less data, the more so.</>,
    <><strong>Ask whether the best model is still clearly better than the baseline model</strong> if its lead is somewhat smaller than it looks.</>,
    <><strong>Follow the model once it is in use.</strong> Its forecasts for new periods are the test that counts.</>,
];

const whatToDo: Slide = {
    title: DO_TITLE,
    part: 1,
    steps: DO.length,
    content: ({ step }) => (
        <>
            <Heading title={DO_TITLE} />
            <Goals step={step} items={DO} />
            <div {...reveal('spec-callout', step < DO.length)}>
                <Callout>Chap is getting a way to estimate the selection bias from the evaluation you already have. It is not in a released version yet.</Callout>
            </div>
        </>
    ),
};

// The closing slide of the whole seminar: one line per part, then the one thing to keep.
const SEMINAR_TITLE = 'What the four parts add up to';
const SEMINAR = [
    <><strong>Part 1.</strong> A model in Chap is trained on past data and gives a forecast as a range of possible values, several periods ahead.</>,
    <><strong>Part 2.</strong> That range is what a decision is made from: how likely cases are to cross a threshold, and which districts come first.</>,
    <><strong>Part 3.</strong> A backtest shows how a model would have done. Read the evaluation plots and the metrics together.</>,
    <><strong>Part 4.</strong> A score means something only next to a baseline model, and the best of many models looks better than it is.</>,
];

const seminar: Slide = {
    title: SEMINAR_TITLE,
    part: 1,
    steps: SEMINAR.length,
    content: ({ step }) => (
        <>
            <Heading kicker="The seminar" title={SEMINAR_TITLE} />
            <Points step={step} items={SEMINAR} />
            <div {...reveal('spec-callout', step < SEMINAR.length)}>
                <Callout>You evaluate the models on your own data. The question is always the same: is this model good enough for the decision it supports?</Callout>
            </div>
        </>
    ),
};

export const presentation: Presentation = {
    slug: 'seminar-comparing-models',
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
                    <Heading kicker="This part" title="By the end of this part you can…" />
                    <Goals
                        step={step}
                        items={[
                            <>Say what a baseline model is, and read whether a model is better or worse than one.</>,
                            <>Say when the scores of two models can be compared, and what an evaluation specification is.</>,
                            <>Explain why the best of many models looks better than it is, and what to do about it.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 1: baseline models ------------------------------------------------------------------------------------
        section(0, 'What would a sensible person guess, with only past case numbers?'),
        // Session 1: the four rules, how each predicts (on its made-up district), and what makes a model a baseline.
        ...takeSlides(session1, ['Four baseline models', 'Demo: how they predict', 'What makes a baseline'], 0),
        // Session 2, on backtests saved from Chap: the rule for each kind of metric, then the table of the Modeling App.
        ...takeSlides(session2, ['How Chap compares a metric with a baseline', 'Configured models compared with the baseline model'], 0),
        reading,
        {
            title: 'Quick check: baseline models',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="A model that is a little worse than the baseline model" />
                    <Quiz
                        question="A model that uses rainfall and temperature scores 15% worse on CRPS than seasonal shift persistence, on the same backtest. What do you do?"
                        options={[
                            { label: 'Do not put it into use: keep the baseline model, or look for a better model', correct: true, explanation: 'Right. The model does not beat a simple rule that uses only past cases, so it is not worth its extra data and effort.' },
                            { label: 'Use the model anyway, because it uses climate data', explanation: 'Using more data does not make a forecast better. The comparison says that here it did not.' },
                            { label: 'Change the split points until the model is ahead', explanation: 'Then you have picked the evaluation that suits the model. Its score would say little about new data.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 2: evaluating many models -----------------------------------------------------------------------------
        section(1, 'When can models be compared, and how far can you trust the best one?'),
        specificationHolds,
        specificationGives,
        // Session 2's experiment with 21 shifted configurations of one baseline model (research results, see the
        // source deck's `custom-data`).
        ...takeSlides(session2, ['An experiment with 21 different models', 'The best model, one year later'], 1),
        chances,
        ...takeSlides(session2, ['When trying many models is risky'], 1),
        whatToDo,
        {
            title: 'Quick check: many models',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="The best of five, or the best of fifty" />
                    <Quiz
                        question="Two teams each report a model that is 8% better than the baseline model. Both used the same data and the same evaluation specification. Team A evaluated 5 configured models, team B evaluated 50. Whose result do you trust more?"
                        options={[
                            { label: 'Team A’s', correct: true, explanation: 'Right. With 50 models it is more likely that the best one was partly lucky, so its lead says less about new data.' },
                            { label: 'Team B’s', explanation: 'More models give more chances to find a good one, but also more chances that the best one was lucky. Its score is more optimistic.' },
                            { label: 'Both the same: 8% is 8%', explanation: 'The score is the same, but not how far it can be trusted. That depends on how many models the best one was picked from.' },
                        ]}
                    />
                </>
            ),
        },

        // Close ------------------------------------------------------------------------------------------------------
        {
            title: 'Take home',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>A <strong>baseline model</strong> follows a simple rule and uses only past cases. Chap runs the baseline models in every evaluation.</>,
                            <>A score means something only <strong>next to a baseline model</strong>. A model that does not beat it is not worth using.</>,
                            <>Compare models only under the <strong>same evaluation specification</strong>: the same data, split points and periods ahead.</>,
                            <>The <strong>best of many models looks better than it is</strong>. Try few models, and read the best score as too optimistic.</>,
                        ]}
                    />
                </>
            ),
        },
        seminar,
    ],
};
