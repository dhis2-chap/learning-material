import './slides/views.css';
import { Callout, Card, Cards, Goals, Heading, Note, Points, Quiz, reuseSlides, SectionSlide, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { latestForecast } from '@learning-material/slides';
import { INCIDENCE_PER } from './decisions';
import { longWeek } from './slides/periods';
import { RankingDemo } from './slides/RankingViews';
import { ForecastWithThresholds, LEVELS, percent, SignalDemo, ValuesAboveThreshold, weeksAt } from './slides/SignalViews';

// Part 2 of the seminar on models and evaluation: what a probabilistic forecast is used for. Two decisions, each
// shown on the latest forecast of this deck's own Chap snapshot (src/chap-data.ts): raising a signal when cases are
// likely to cross a threshold, and ranking org units to decide where a limited resource goes first. How well a
// model supports these decisions is measured in Part 3 (seminar-evaluation), not here.
//
// Words: the Modeling App says "signal" and "signal policy" (chap-core's code says alert and alert policy). The
// probability of crossing a threshold is the "exceedance probability"; the probability a level asks for is the
// `exceedance_threshold` of the level in chap-core, called the required probability on these slides.

const TITLE = 'Decisions from probabilistic forecasts';
const LABEL = 'Part 2';
const SUMMARY = 'How a probabilistic forecast supports decisions: the probability of crossing a threshold, and ranking districts or facilities.';
const PARTS = ['Crossing a threshold', 'Ranking districts and facilities'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

const people = INCIDENCE_PER.toLocaleString('en');

/** The policy of the snapshot in one sentence per level, e.g. "monitor: the average … + 1 standard deviation, at 50%". */
const POLICY_LEVELS = LEVELS.map(level => (
    <><strong>{level.name}</strong>: the {level.description}, with a required probability of {percent(level.required)}.</>
));

/** The quick check of part 1 uses the week of the forecast most likely to cross the first level's threshold. */
const QUIZ_WEEK = weeksAt(0).reduce<ReturnType<typeof weeksAt>[number] | undefined>((best, week) => (!best || week.share > best.share ? week : best), undefined);
const QUIZ_RAISED = QUIZ_WEEK ? QUIZ_WEEK.share >= LEVELS[0].required : false;

export const presentation: Presentation = {
    slug: 'seminar-decisions',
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
                    <Heading kicker="Today" title="By the end of this session you can…" />
                    <Goals
                        step={step}
                        items={[
                            <>Explain that the probability of crossing a threshold is the share of the forecast’s possible values above it.</>,
                            <>Say how a signal policy turns that probability into a signal, and what changes when it asks for a lower or a higher probability.</>,
                            <>Rank org units by forecast cases per person, and tell when the order is too uncertain to rely on.</>,
                        ]}
                    />
                </>
            ),
        },
        // The forecast everything in this deck is worked out from, as the slide library shows it.
        ...reuseSlides([latestForecast], undefined),
        {
            title: 'One forecast, different decisions',
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="One forecast, different decisions" lede="A probabilistic forecast gives many possible values for each week. What you read from them depends on the decision." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Should we prepare for unusually many cases?</strong> Read the probability that cases cross a threshold.</>,
                            <><strong>Where should a limited resource go first?</strong> Read the order of the org units.</>,
                            <>Both read the same forecast, in different ways.</>,
                            <>How good the forecast must be depends on the decision and on the place. There is no single limit for “good enough”.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 1: the probability of crossing a threshold, and the signal it raises --------------------------------
        section(0, 'How likely is it that cases pass the number where you would act?'),
        {
            title: 'A threshold says what unusually many cases is',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="A threshold says what unusually many cases is" lede="One number of cases for each org unit and each week (or month)." />
                    <Points
                        step={step}
                        items={[
                            <>Chap works it out from the cases reported in the <strong>same week in earlier years</strong>, so the threshold follows the season.</>,
                            <><strong>Seasonal:</strong> the average of those weeks plus a number of standard deviations: 2 unless you choose another number.</>,
                            <><strong>Percentile:</strong> a percentile of those weeks in the most recent complete years: the 75th unless you choose another. This is the endemic channel used in malaria surveillance.</>,
                            <>Which of the two, and how high, is a choice you make when you set up a signal policy.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'The forecast and the thresholds',
            part: 0,
            content: () => (
                <>
                    <Heading title="The forecast and the thresholds" lede="The same forecast, with the two thresholds of the signal policy of this prediction setup." />
                    <ForecastWithThresholds />
                    <Note>The median is below both thresholds every week. In some weeks, part of the bands is above them. The case numbers are simulated.</Note>
                </>
            ),
        },
        {
            title: 'Count the possible values above the threshold',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="Count the possible values above the threshold"
                        lede="One week of the forecast as 99 possible values. The share above the threshold is the probability that cases cross it: the exceedance probability."
                    />
                    <ValuesAboveThreshold />
                    <Note>The 99 values are the forecast’s 1% to 99% quantiles. Chap counts its samples in the same way.</Note>
                </>
            ),
        },
        {
            title: 'A signal policy turns the probability into a signal',
            part: 0,
            steps: 3 + POLICY_LEVELS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="A signal policy turns the probability into a signal" lede="A signal policy has one or more levels. Each level has a threshold and a required probability." />
                    <Points
                        step={step}
                        items={[
                            <>A level raises a signal for a week when the probability of crossing its threshold is <strong>at least the required probability</strong>.</>,
                            <>When several levels are reached, the signal gets the most severe of them.</>,
                            ...POLICY_LEVELS.map((level, index) => <>{index === 0 ? 'In this prediction setup: ' : ''}{level}</>),
                            <>A signal is reviewed in the Modeling App, and approved or declined, before it is used.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Demo: move the required probability',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="Demo: move the required probability"
                        lede="Each bar is one week of the forecast: the probability that cases cross the threshold. A week raises a signal when its bar reaches the red line."
                    />
                    <SignalDemo />
                </>
            ),
        },
        {
            title: 'A lower or a higher required probability',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <div className="decision-cards">
                    <Heading title="A lower or a higher required probability" />
                    <Cards columns={2}>
                        <Card title="Lower, for example 20%">
                            <ul>
                                <li>More weeks raise a signal.</li>
                                <li>Fewer outbreaks come without a signal.</li>
                                <li>More signals are false alarms.</li>
                            </ul>
                        </Card>
                        <div className={step < 1 ? 'reveal-hidden' : undefined} aria-hidden={step < 1 || undefined}>
                            <Card title="Higher, for example 80%">
                                <ul>
                                    <li>Fewer weeks raise a signal.</li>
                                    <li>Fewer signals are false alarms.</li>
                                    <li>More outbreaks come without a signal.</li>
                                </ul>
                            </Card>
                        </div>
                    </Cards>
                    <div className={step < 2 ? 'reveal-hidden' : undefined} aria-hidden={step < 2 || undefined}>
                        <Callout>
                            <p>Which is right depends on the decision: what does it cost to act when nothing happens, and what does it cost to be unprepared? Part 3 shows how to measure both on past data.</p>
                        </Callout>
                    </div>
                </div>
            ),
        },
        {
            title: 'Quick check: is a signal raised?',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Is a signal raised?" />
                    {QUIZ_WEEK ? (
                        <Quiz
                            question={`In ${longWeek(QUIZ_WEEK.period)}, ${QUIZ_WEEK.above} of the ${QUIZ_WEEK.values.length} possible values are above the threshold of the level “${LEVELS[0].name}”. The level has a required probability of ${percent(LEVELS[0].required)}. Is a signal raised?`}
                            options={[
                                {
                                    label: 'Yes',
                                    correct: QUIZ_RAISED,
                                    explanation: QUIZ_RAISED
                                        ? `The probability is ${percent(QUIZ_WEEK.share)}, which is at least ${percent(LEVELS[0].required)}.`
                                        : `The probability is ${percent(QUIZ_WEEK.share)}, which is less than ${percent(LEVELS[0].required)}.`,
                                },
                                {
                                    label: 'No',
                                    correct: !QUIZ_RAISED,
                                    explanation: QUIZ_RAISED
                                        ? `The probability is ${percent(QUIZ_WEEK.share)}, which is at least ${percent(LEVELS[0].required)}, so a signal is raised.`
                                        : `The probability is ${percent(QUIZ_WEEK.share)}, which is less than ${percent(LEVELS[0].required)}. The same week would raise a signal if the level asked for ${percent(Math.floor(QUIZ_WEEK.share * 20) / 20)}.`,
                                },
                                {
                                    label: 'Yes, because some of the possible values are above the threshold',
                                    explanation: `Some is not enough. The level asks for at least ${percent(LEVELS[0].required)} of the possible values above the threshold.`,
                                },
                            ]}
                        />
                    ) : <Note>Chap has no threshold for the weeks of this forecast.</Note>}
                </>
            ),
        },

        // Part 2: ranking org units -------------------------------------------------------------------------------
        section(1, 'Where should a limited resource go first?'),
        {
            title: 'A ranking only asks for the order',
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="A ranking only asks for the order" lede="An org unit is a place in DHIS2: a province, a district or a facility." />
                    <Points
                        step={step}
                        items={[
                            <>When there is only enough for some org units, the question is <strong>which ones first</strong>, not how many cases each will have.</>,
                            <>A forecast can be far off in the number of cases and still put the org units in the right order.</>,
                            <>Rank by <strong>cases per person</strong>. By cases alone, a large org unit comes first just because it is large.</>,
                            <>So a ranking per person needs a population for every org unit in the dataset.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Demo: rank the org units of the forecast',
            part: 1,
            content: () => (
                <>
                    <Heading
                        title="Demo: rank the org units of the forecast"
                        lede={`The median forecast for one week in every org unit of the prediction setup. Switch between cases and cases per ${people} people.`}
                    />
                    <RankingDemo initialMeasure="cases" />
                </>
            ),
        },
        {
            title: 'The median gives an order, the bands say how sure it is',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="The median gives an order, the bands say how sure it is" />
                    <Points
                        step={step}
                        items={[
                            <>Two org units next to each other in the list often have <strong>bands that overlap</strong>. The forecast cannot tell which of them will have more cases.</>,
                            <>What matters is the line between those that get the resource and those that do not: how many org units just below it could belong above it?</>,
                            <>If many could, the forecast supports “these are among the highest”, not an exact top list.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Demo: the ranking with the 80% bands',
            part: 1,
            content: () => (
                <>
                    <Heading
                        title="Demo: the ranking with the 80% bands"
                        lede="The same ranking. Orange marks an org unit below the red line whose band reaches above the median of the last one above the line."
                    />
                    <RankingDemo initialBands />
                </>
            ),
        },
        {
            title: 'Ranking facilities',
            part: 1,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading title="Ranking facilities" lede="The same reading works for facilities, when the forecast is made for each facility." />
                    <Points
                        step={step}
                        items={[
                            <>The order comes from the forecast for each facility, as for the org units in the demo.</>,
                            <>A ranking per person needs a population for each facility: the people it serves.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Quick check: overlapping bands',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Overlapping bands" />
                    <Quiz
                        question="Two districts are next to each other in the ranking, and their 80% bands overlap almost completely. You have enough for one of them. What does the forecast tell you?"
                        options={[
                            { label: 'The one ranked higher will have more cases per person', explanation: 'Its median is higher, but the bands say that either of them could end up with more.' },
                            { label: 'It cannot tell them apart: use what else you know to choose', correct: true, explanation: 'Which of the two comes first has to be decided from something else, such as local knowledge.' },
                            { label: 'The forecast is wrong and should not be used', explanation: 'Overlapping bands are not an error. They show how unsure the forecast is.' },
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Take home',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>The same forecast answers different questions. <strong>Which one you ask depends on the decision.</strong></>,
                            <>The <strong>probability of crossing a threshold</strong> is the share of the forecast’s possible values above it.</>,
                            <>A <strong>signal policy</strong> sets the thresholds and the required probability. Lower gives more signals and more false alarms, higher gives fewer of both.</>,
                            <>A <strong>ranking</strong> uses only the order of the org units, by cases per person. Where bands overlap, the order is not known.</>,
                        ]}
                    />
                </>
            ),
        },
    ],
};
