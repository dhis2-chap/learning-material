import type { ReactNode } from 'react';
import {
    Card,
    Cards,
    Feature,
    Goals,
    Heading,
    LiveLeaderboard,
    LivePoll,
    Note,
    Points,
    SectionSlide,
    takeSlides,
    Takeaways,
    TitleSlide,
    type Presentation,
    type QuizQuestion,
} from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { FEEDBACK_QUESTIONS, MATCH_QUESTIONS, PIPELINE_QUESTIONS, ROUNDS_QUESTIONS } from './questions';

// Session 4 of the webinar series: one experiment on real monthly dengue cases from Laos (climate-demo-dev). Models
// have long been given temperature and rainfall (round 1). Open Geo Service brings in more covariates: daily highs and
// lows (round 2), then relative humidity (round 3), each a configured model in the same evaluation table. The Climate
// App is only mentioned, as how temperature and rainfall came into DHIS2 before.
//
// Facts about Open Geo Service come from its docs (dhis2/open-geo-service main, 1 Dec 2026: web_interface.md,
// workflows.md, importing_to_dhis2.md, plugins/rasters/era5_land_cds.yaml); about the guided setup from the Modeling
// App (chap-frontend #355, GuidedSetupPage). Placeholders:
// - Demo slides use `Feature` without a recording: "Recording to come" until the clips are made.
// - `RoundsTable` shows the rounds without scores until the backtests have run on climate-demo-dev and are saved with
//   `pnpm snapshot`. Never fill in scores by hand.

const TITLE = 'Getting the data Chap needs with Open Geo Service';
const LABEL = 'Session 4';
const SUMMARY = 'Dengue in Laos: do more climate covariates, brought in with Open Geo Service, make a better model?';

export const PARTS = ['Where we left off', 'What else could matter for dengue', 'A new covariate with Open Geo Service', 'Did the new covariates help?'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** A list revealed one point at a time. */
const pointsSlide = (part: number, title: string, lede: string | undefined, items: ReactNode[], kicker?: string): Slide => ({
    title,
    part,
    steps: items.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker={kicker} title={title} lede={lede} />
            <Points step={step} items={items} />
        </>
    ),
});

/** A step shown in the tool: a recording (or the live demo) on the left, what to notice on the right. */
const demoSlide = (part: number, title: string, caption: string, points: ReactNode[]): Slide => ({
    title,
    part,
    steps: points.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker="Demo" title={title} />
            <Feature caption={caption} points={points} step={step} />
        </>
    ),
});

/** One question per slide, answered on phones through the QR code. */
const quizSlides = (part: number, kicker: string, questions: QuizQuestion[]): Slide[] =>
    questions.map((question, index) => ({
        title: `${kicker}: question ${index + 1}`,
        part,
        live: [question],
        content: () => (
            <>
                <Heading kicker="Check" title={questions.length > 1 ? `${kicker}: question ${index + 1} of ${questions.length}` : kicker} />
                <LivePoll question={question} />
            </>
        ),
    }));

/** The three rounds of the experiment: each one a configured model with these covariates. */
const ROUNDS = [
    { round: 'Round 1', covariates: 'Temperature and rainfall' },
    { round: 'Round 2', covariates: 'Round 1, with daily highs and lows of temperature' },
    { round: 'Round 3', covariates: 'Round 2, with relative humidity' },
];

/**
 * The evaluation table of the rounds, `shown` rows of it. Placeholder: the scores come from the backtests on
 * climate-demo-dev, saved in src/data/chap.json, once they have run.
 */
const RoundsTable = ({ shown }: { shown: number }) => (
    <>
        <table className="versus">
            <thead>
                <tr><th scope="col" /><th scope="col">Covariates</th><th scope="col">CRPS</th><th scope="col">Against the baseline models</th></tr>
            </thead>
            <tbody>
                {ROUNDS.map((row, index) => (
                    <tr key={row.round} className={index >= shown ? 'reveal-hidden' : undefined} aria-hidden={index >= shown || undefined}>
                        <th scope="row">{row.round}</th>
                        <td>{row.covariates}</td>
                        <td>To come</td>
                        <td>To come</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <Note>Placeholder: the scores come from the evaluation on Chap, once it has run.</Note>
    </>
);

export const presentation: Presentation = {
    slug: 'session-4',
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
                            <>Know how to choose covariates from the disease, and check that a model can use them.</>,
                            <>Be able to follow the steps in Open Geo Service from a data source to values in DHIS2.</>,
                            <>Know how to give the new covariates to a model in the guided setup of the Modeling App.</>,
                            <>Be able to read from an evaluation whether the new covariates helped.</>,
                        ]}
                    />
                </>
            ),
        },
        // The same join slide as Sessions 1 to 3: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: the same disease and evaluation as Sessions 2 and 3, and round 1 -------------------------------------
        section(0, 'What have our models been given so far?'),
        pointsSlide(0, 'Today’s experiment', 'Dengue again, as in Sessions 2 and 3, now with real cases from Laos, every month.', [
            // TODO(check): that the permission for the real Lao data covers a public webinar and this public site.
            <><strong>Round 1:</strong> temperature and rainfall, what models have been given for a long time. Most of you have imported them with the Climate App.</>,
            <><strong>Round 2:</strong> add the daily highs and lows of temperature, from Open Geo Service.</>,
            <><strong>Round 3:</strong> add relative humidity, from Open Geo Service.</>,
            <>Each round is a configured model in the same evaluation, next to the baseline models.</>,
        ]),
        demoSlide(0, 'The guided setup in the Modeling App', 'Modeling App: Guided setup (experimental)', [
            <><strong>Decision and data:</strong> say what the predictions should help decide, and import the cases and covariates from DHIS2.</>,
            <>The import starts with the columns most models read. Choose the DHIS2 data item for each.</>,
            <><strong>Evaluate:</strong> choose the backtest parameters, then the modeling packages and a configuration of each.</>,
            <>The baseline models run anyway. The evaluation table fills in as the models finish.</>,
        ]),
        {
            title: 'Round 1 in the evaluation table',
            part: 0,
            content: () => (
                <>
                    <Heading title="Round 1 in the evaluation table" lede="Dengue in Laos, every month." />
                    <RoundsTable shown={1} />
                </>
            ),
        },

        // Part 2: from the disease to the covariates, and what the model can take --------------------------------------
        section(1, 'Which covariates could help, and in what shape?'),
        pointsSlide(1, 'Start from the disease', 'What drives the disease tells you which covariates to look for.', [
            // TODO(source): cite one or two published studies of dengue and climate, from the literature the team uses.
            <>Dengue is spread by mosquitoes. <strong>Temperature</strong> affects how fast the mosquitoes and the virus develop.</>,
            <><strong>Rainfall</strong> and <strong>humidity</strong> affect where mosquitoes breed and how long they live.</>,
            <>Where to look: your own experience, colleagues, and published studies of the disease.</>,
        ]),
        {
            title: 'A monthly mean hides the highs and lows',
            part: 1,
            content: () => (
                <>
                    <Heading title="A monthly mean hides the highs and lows" lede="Two months can have the same mean temperature and very different days." />
                    <Cards columns={2}>
                        <Card title="Daily highs and lows"><p>The mean of the hottest hour of each day, and of the coolest, over the month.</p></Card>
                        <Card title="Relative humidity"><p>How much water the air holds, compared with the most it can hold at that temperature, as a monthly mean.</p></Card>
                    </Cards>
                </>
            ),
        },
        pointsSlide(1, 'Check what the model can use', 'A covariate only helps if the configured model reads it.', [
            <>Some modeling packages accept <strong>additional continuous covariates</strong> that you choose.</>,
            <>In the guided setup: <strong>Set your own configuration…</strong> shows the field only for those packages.</>,
            <>Write the covariate exactly as the column is called in the dataset.</>,
        ]),
        pointsSlide(1, 'Questions to answer before you import', undefined, [
            <><strong>Which variable?</strong> For example the daily highs of temperature.</>,
            <><strong>Which org units?</strong> The same level as your case data.</>,
            <><strong>Which periods?</strong> The same as your case data: months.</>,
            <><strong>Which years?</strong> All the years you have cases for. A backtest needs them.</>,
        ]),
        ...quizSlides(1, 'Matching the data', MATCH_QUESTIONS),

        // Part 3: one covariate, relative humidity, from the data source to DHIS2 -----------------------------------
        section(2, 'How does relative humidity get from the data source into DHIS2?'),
        pointsSlide(2, 'Open Geo Service', 'A service run on your own server, for your country.', [
            <>It fetches climate and other data and <strong>keeps it on your server</strong>.</>,
            <>It works out a value for each <strong>org unit</strong> and sends the values to DHIS2.</>,
            <>Fetching data and sending it to DHIS2 need <strong>operator access</strong>. Ask who has it in your country.</>,
        ]),
        demoSlide(2, 'Fetch relative humidity from ERA5-Land', 'Open Geo Service: the Data sources page', [
            <>Open Geo Service works out relative humidity for every day from ERA5-Land’s temperature and dewpoint, from 1950.</>,
            <>Choose the start and the end date: as far back as your case data.</>,
            <>The same for the daily highs and lows of temperature.</>,
        ]),
        demoSlide(2, 'Get your org units from DHIS2', 'Open Geo Service: org units fetched from DHIS2', [
            <>Fetch them, to get the latest org units and boundaries from DHIS2.</>,
            <>Each one keeps its DHIS2 id, so the values land on the right org unit.</>,
        ]),
        demoSlide(2, 'Make a monthly dataset from the daily one', 'Open Geo Service: a monthly dataset made from a daily one', [
            <>Open Geo Service sends values for the dataset’s own period. It does not turn days into months on the way.</>,
            <>Make a new dataset with the <strong>mean of each month</strong>.</>,
            <>This is not on the web page yet: someone technical does it once, through the service’s API.</>,
        ]),
        demoSlide(2, 'Set up a pipeline to DHIS2', 'Open Geo Service: the Pipelines page', [
            <>Choose the monthly dataset and your org units.</>,
            <>Choose how the values inside each org unit are combined: the <strong>mean</strong>.</>,
            <>Choose the DHIS2 data element. It has to exist in DHIS2 first.</>,
            <>Run a <strong>dry run</strong> on a short range of dates: DHIS2 checks the values and stores nothing.</>,
            <>Go live, then <strong>Run once</strong> for all the dates you need.</>,
        ]),
        demoSlide(2, 'Check the values in DHIS2', 'DHIS2: the imported values for one org unit', [
            <>Look at one org unit over several years.</>,
            <>Look for gaps and values that look wrong.</>,
            <>Check that the months match your case data.</>,
            <>Run the <strong>analytics tables</strong>: the Modeling App reads the values only after that.</>,
        ]),
        ...quizSlides(2, 'From the data source to DHIS2', PIPELINE_QUESTIONS),

        // Part 4: rounds 2 and 3 in the guided setup, the table, and how to read it ----------------------------------
        section(3, 'What does the evaluation say?'),
        demoSlide(3, 'Rounds 2 and 3 in the guided setup', 'Modeling App: a configuration of your own, with more covariates', [
            <>New columns are new data, so <strong>start a new setup</strong>: the cases and all the covariates.</>,
            <>Evaluate the three rounds in it, so they share the same backtest.</>,
            <>For each round: <strong>Set your own configuration…</strong>, and add its covariates.</>,
        ]),
        {
            title: 'The three rounds side by side',
            part: 3,
            steps: ROUNDS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="The three rounds side by side" lede="Dengue in Laos, every month, in one evaluation." />
                    <RoundsTable shown={step + 1} />
                </>
            ),
        },
        pointsSlide(3, 'Reading the table', 'As in Sessions 1 to 3.', [
            <>Compare each round with the <strong>baseline models</strong>, using the CRPS.</>,
            <>Compare rounds 2 and 3 with round 1: do the new covariates help?</>,
            <>Each round adds a model to the evaluation. Look at the <strong>selection bias</strong> under the table before you trust a small gain.</>,
            <>In an evaluation, Chap does not know the climate of the months it forecasts: it uses the usual values for that time of year. The covariates help through the months before.</>,
        ]),
        ...quizSlides(3, 'Reading the rounds', ROUNDS_QUESTIONS),
        pointsSlide(3, 'More you can try', 'Open Geo Service has more data than today’s rounds used. These take more than today’s steps.', [
            <><strong>Elevation</strong> and <strong>population</strong>: they do not change every month, so they need a different way into DHIS2.</>,
            <>The share of each org unit that is <strong>urban</strong>, from land cover, and <strong>days above a temperature</strong> in each month: made through the API, like the monthly mean.</>,
            <>Keeping the data up to date: Open Geo Service can fetch new data on a <strong>schedule</strong>, and a pipeline then sends it to DHIS2. The operator sets this up.</>,
        ]),
        {
            title: 'Take home',
            part: 3,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            'Choose covariates from the disease, and check that the model can read them.',
                            'Import for the same org units, months and years as your case data.',
                            'Open Geo Service: fetch the data, make it monthly, set up a pipeline, dry run, go live.',
                            'Add the covariates one round at a time, in one evaluation, and compare with the baseline model.',
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Leaderboard',
            part: 3,
            content: () => (
                <>
                    <Heading title="Leaderboard" />
                    <LiveLeaderboard />
                </>
            ),
        },
        ...FEEDBACK_QUESTIONS.map((question, index): Slide => ({
            title: `Your feedback ${index + 1}`,
            part: 3,
            live: [question],
            content: () => (
                <>
                    <Heading kicker="Your feedback" title={`Before you go: ${index + 1} of ${FEEDBACK_QUESTIONS.length}`} />
                    <LivePoll question={question} />
                </>
            ),
        })),
    ],
};
