import { Callout, Goals, Heading, Points, Quiz, reuseSlides, SectionSlide, Takeaways, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { latestForecast } from '@learning-material/slides';
import { chap } from './chap-data';
import { ForecastByWeek } from './slides/ForecastByWeek';
import { trainedAgain, trainingAndPredicting } from './slides/training';

// Part 1 of the seminar on models and evaluation. The model terms and the package-to-forecast demo are taken from the
// autumn webinars (Session 1 and 2); training and predicting, the forecast read period by period and the slides on
// forecasting several periods ahead are this deck's own, on the Chap forecast saved with it (src/data/chap.json).
// Decisions from a forecast are Part 2 (seminar-decisions), evaluation Part 3, baselines and many models Part 4.

const TITLE = 'Models and probabilistic forecasts';
const LABEL = 'Part 1';
const SUMMARY = 'What a model is in Chap: training, training again and predicting, and forecasts that give a range of values several periods ahead.';
const PARTS = ['What a model is', 'Probabilistic forecasts', 'Forecasting several periods ahead'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** How many periods the saved forecast covers, and what a period is in it ("12 weeks"). */
const FORECAST_PERIODS = chap.data.forecast.prediction.periods;
const PERIOD = chap.data.setup.periodType === 'week' ? 'week' : chap.data.setup.periodType === 'month' ? 'month' : 'period';

export const presentation: Presentation = {
    slug: 'seminar-models',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={`Seminar on models and evaluation · ${LABEL}`} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'What you will be able to do',
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="Part 1 of 4" title="By the end of this part you can…" />
                    <Goals
                        step={step}
                        items={[
                            <>Say what a <strong>modeling package</strong>, a <strong>configured model</strong> and a <strong>trained model</strong> are, and when a model is trained again.</>,
                            <>Read a <strong>probabilistic forecast</strong>: the median, the 50% band and the 80% band.</>,
                            <>Explain what it means that one forecast covers <strong>several periods ahead</strong>.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 1: what a model is, and training, training again and predicting --------------------------------------
        section(0, 'When someone says “the model”, which thing do they mean?'),
        // The four stages in one picture (Session 2), then the demo and the hidden steps (Session 1). No data in these.
        ...takeSlides(session2, ['The model terms in one picture'], 0),
        ...takeSlides(session1, ['Demo: from package to forecast', 'The steps you do not see'], 0),
        trainingAndPredicting,
        trainedAgain,
        {
            title: 'Check: training',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Which model made the forecast?" />
                    <Quiz
                        question="Last month you made a forecast in Chap. This month new case numbers have come in, and you ask for a new forecast with the same configured model. What happens?"
                        options={[
                            { label: 'The trained model from last month is used again, as it was', explanation: 'No. Chap trains the configured model again when it makes a new forecast.' },
                            { label: 'The configured model is trained again, on all the data including the new numbers, and then predicts', correct: true, explanation: 'Yes. The configured model is the same, the trained model is new.' },
                            { label: 'You have to configure the model again first', explanation: 'No. The choices in the configured model stay the same. Only the training is done again.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 2: a forecast is many possible values ---------------------------------------------------------------
        section(1, 'Why does a forecast give a band and not one number?'),
        {
            title: 'A forecast is not one number',
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="A forecast is not one number" lede="Nobody can know next month’s cases exactly." />
                    <Points
                        step={step}
                        items={[
                            <><strong>One number hides how sure the model is.</strong> “40 cases” can mean “almost certainly between 35 and 45” or “anything from 5 to 200”.</>,
                            <><strong>A probabilistic forecast gives many possible values</strong> for each period: numbers of cases the model thinks could happen.</>,
                            <><strong>A plot shows them as a median and bands.</strong> Where the model is unsure, the bands are wide.</>,
                            <><strong>Chap requires this of every model.</strong></>,
                        ]}
                    />
                </>
            ),
        },
        // Session 2's slide on what the bands mean: points per week, then the bands that hold 8 of 10 and half of them.
        // Its forecast is invented (it says so on the slide); see the report on custom data for this deck.
        ...takeSlides(session2, ['Reading the bands'], 1),
        // A forecast from Chap, as the Modeling App draws it (the slide library, this deck's snapshot).
        ...reuseSlides([latestForecast], 1),
        {
            title: 'Demo: reading one week of the forecast',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Demo" title={`Reading one ${PERIOD} of the forecast`} lede={`The same forecast, one column per ${PERIOD}. Pick a ${PERIOD} and say what the forecast tells you about it.`} />
                    <ForecastByWeek focus="values" />
                </>
            ),
        },
        {
            title: 'Check: the 80% band',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="What does the band say?" />
                    <Quiz
                        question="For one week, a forecast has a median of 20 cases and an 80% band from 10 to 45. Which statement is right?"
                        options={[
                            { label: 'There will be 20 cases', explanation: 'No. 20 is the middle of the possible values: half of them are below, half above.' },
                            { label: 'There cannot be more than 45 cases', explanation: 'No. 1 in 10 possible values is above the 80% band.' },
                            { label: '8 of every 10 possible values are between 10 and 45', correct: true, explanation: 'Yes. And 1 in 10 is below 10, 1 in 10 above 45.' },
                        ]}
                    />
                </>
            ),
        },

        // Part 3: several periods ahead ----------------------------------------------------------------------------
        section(2, 'How far ahead does one forecast look?'),
        {
            title: 'One forecast, several periods ahead',
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="One forecast, several periods ahead" lede="A forecast is made at one time, for more than one period." />
                    <Points
                        step={step}
                        items={[
                            <><strong>Each period ahead has its own possible values</strong>: its own median and its own bands. 1 {PERIOD} ahead and 3 {PERIOD}s ahead are separate answers.</>,
                            <><strong>Further ahead gives more time to act.</strong> Ordering supplies or planning a campaign takes longer than one {PERIOD}.</>,
                            <><strong>Further ahead is usually harder.</strong> More can happen between now and then that the model cannot know.</>,
                            <><strong>When you use a forecast, say how far ahead it is.</strong> “The forecast for {PERIOD} 3” means little without “made 1 {PERIOD} before” or “made 3 {PERIOD}s before”.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Demo: near and far in one forecast',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Demo"
                        title="Near and far in one forecast"
                        lede={`This forecast covers ${FORECAST_PERIODS} ${PERIOD}s. Pick a ${PERIOD} and compare it with the first one.`}
                    />
                    <ForecastByWeek focus="horizon" />
                </>
            ),
        },
        {
            title: 'How far ahead Chap forecasts',
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="How far ahead Chap forecasts" lede="You choose the number of periods." />
                    <Points
                        step={step}
                        items={[
                            <><strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {FORECAST_PERIODS} {PERIOD}s.</>,
                            <><strong>In a backtest</strong> the model forecasts the same number of periods ahead from every pretended now-point. Chap’s default is 12 periods for weekly data and 3 for monthly data.</>,
                            <><strong>A wider band further ahead is not guaranteed.</strong> The band shows how unsure the model says it is. Whether it is right, near and far ahead, is what an evaluation must show.</>,
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 2 ? 'reveal-hidden' : undefined} aria-hidden={step < 2 || undefined}>
                        <Callout>
                            <p>Evaluate a model as far ahead as you plan to use its forecasts. Part 3 of the seminar is about evaluation.</p>
                        </Callout>
                    </div>
                </>
            ),
        },
        {
            title: 'Check: periods ahead',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Two forecasts for the same month" />
                    <Quiz
                        question="A forecast made in March covers April, May and June. A forecast made in May also covers June. Which statement is right?"
                        options={[
                            { label: 'The two forecasts for June should be the same', explanation: 'No. The forecast made in May has seen two more months of data, and is made 1 month ahead, not 3.' },
                            { label: 'They are two different forecasts for June: one made 3 months ahead, one made 1 month ahead', correct: true, explanation: 'Yes. That is why we say how far ahead a forecast was made.' },
                            { label: 'Only the forecast made in May is a real forecast', explanation: 'No. Both are forecasts. The one made in March gave more time to act.' },
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Take home',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>“The model” can be a modeling package, a configured model or a trained model. The trained model makes the forecast.</>,
                            <>Chap trains the configured model again for every new forecast. A backtest trains once unless you ask for more.</>,
                            <>A forecast is many possible values for each period. Read the median together with the 50% and 80% bands.</>,
                            <>One forecast covers several periods ahead. Always say how far ahead.</>,
                            <>Next, Part 2: how to make decisions from a forecast like this.</>,
                        ]}
                    />
                </>
            ),
        },
    ],
};
