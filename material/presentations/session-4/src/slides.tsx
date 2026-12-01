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
    reuseSlides,
    SectionSlide,
    takeSlides,
    Takeaways,
    TitleSlide,
    type Presentation,
    type QuizQuestion,
} from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { backtestAgainstActual } from '@learning-material/slides';
import { chap } from './chap-data';
import { FEEDBACK_QUESTIONS, MATCH_QUESTIONS, PIPELINE_QUESTIONS } from './questions';

// Session 4 of the webinar series: one flow from a disease to a model run on the right climate data. Sessions 1 to 3
// started from data already in Chap; this one shows how it gets there. Facts about Open Geo Service come from its docs
// (dhis2/open-geo-service, docs/importing_to_dhis2.md, built_in_datasets.md, authentication.md, main on 30 Nov 2026),
// about the Climate App from dhis2/climate-app (src/data/datasets.js, src/components/import). Demo slides use `Feature`
// without a recording: it shows "Recording to come" until a clip or a live demo is decided.

const TITLE = 'Getting the data Chap needs with Open Geo Service';
const LABEL = 'Session 4';
const SUMMARY = 'From the disease you work on to a model run on the right climate data: what to import, and how.';

export const PARTS = ['From the disease to the data', 'Two ways to get climate data into DHIS2', 'Step by step with Open Geo Service', 'From DHIS2 to a model'];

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

/** The dataset on Chap master that the backtest below is run on, read from this presentation's snapshot. */
const DatasetOnChap = () => {
    const { dataset } = chap.data;
    const periods = [...new Set(dataset.observations.map(o => o.period))].sort();
    const features = [...new Set(dataset.observations.map(o => o.featureName))].filter((name): name is string => !!name && name !== dataset.targetColumn);
    const years = periods.length ? `${periods[0].slice(0, 4)} to ${periods[periods.length - 1].slice(0, 4)}` : '';
    return (
        <>
            <Heading title="A dataset with temperature from Open Geo Service" lede="A dataset on Chap’s demo server." />
            <Cards columns={3}>
                <Card title="Cases">
                    <p>Dengue cases, every week, {years}. The numbers are simulated.</p>
                </Card>
                <Card title="Climate">
                    <p>{features.map(name => name.replace(/_/g, ' ')).join(', ')}, from Open Geo Service, for the same org units and weeks.</p>
                </Card>
                <Card title="Size">
                    <p>{periods.length} weeks for each org unit: enough years for an evaluation.</p>
                </Card>
            </Cards>
        </>
    );
};

const ROUTES = [
    { aspect: 'Where the data comes from', climateApp: 'Google Earth Engine, at the moment you import', geoService: 'Kept on your own server, fetched from the sources' },
    { aspect: 'How values add up to an org unit', climateApp: 'Set for each dataset', geoService: 'You choose: mean, sum, min, max or median' },
    { aspect: 'Period types', climateApp: 'Daily, weekly or monthly', geoService: 'The dataset’s own: daily or monthly for climate data' },
    { aspect: 'Before anything is stored', climateApp: 'Review, then import', geoService: 'A dry run that DHIS2 checks, then go live' },
];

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
                            <>Know how to choose the climate data a model needs, from the disease and from the model.</>,
                            <>Know the two ways to get climate data into DHIS2: the Climate App and Open Geo Service.</>,
                            <>Be able to follow the steps in Open Geo Service from a dataset to values in DHIS2.</>,
                            <>Know how to use those values in the Modeling App and check the result.</>,
                        ]}
                    />
                </>
            ),
        },
        // The same join slide as Sessions 1 to 3: the QR code opens this session's quizzes.
        ...takeSlides(session1, ['There will be quizzes!'], undefined),

        // Part 1: what to import, decided before opening any tool --------------------------------------------------
        section(0, 'Which data does the model need, and in what shape?'),
        pointsSlide(
            0,
            'From the disease to a model run',
            'Sessions 1 to 3 started with the data already in Chap. Today we follow it from the start.',
            [
                <><strong>Choose the covariates</strong> from the disease and the model.</>,
                <><strong>Get the climate data</strong> with Open Geo Service.</>,
                <><strong>Send it to DHIS2</strong> as data values for your org units.</>,
                <><strong>Run an evaluation</strong> on it in the Modeling App.</>,
                <><strong>Read the evaluation</strong> as in Sessions 1 to 3.</>,
            ],
        ),
        pointsSlide(0, 'Start from the disease', 'What drives the disease tells you which covariates to look for.', [
            <>Mosquito-borne diseases such as dengue and malaria: <strong>temperature</strong> and <strong>rainfall</strong> affect the mosquitoes.</>,
            <>Where to look: your own experience, colleagues, and published studies of the disease.</>,
        ]),
        pointsSlide(0, 'Check what the model can use', 'A covariate only helps if the model takes it.', [
            <>A modeling package (in the Modeling App: a model template) says which covariates it <strong>needs</strong>. Without them, the model cannot run.</>,
            <>Some also accept <strong>extra covariates</strong> that you choose.</>,
            <>The Modeling App shows both when you configure a model.</>,
        ]),
        pointsSlide(0, 'Questions to answer before you import', undefined, [
            <><strong>Which variable?</strong> For example mean temperature, or total rainfall.</>,
            <><strong>Which org units?</strong> The same level as your case data, such as districts.</>,
            <><strong>Which periods?</strong> The same as your case data, such as weeks.</>,
            <><strong>Which years?</strong> All the years you have cases for. A backtest needs them.</>,
        ]),
        ...quizSlides(0, 'Matching the data', MATCH_QUESTIONS),

        // Part 2: the Climate App as the way most countries do it today, then what Open Geo Service changes ---------
        section(1, 'Which tool gets the climate data into DHIS2?'),
        pointsSlide(1, 'The Climate App', 'The way most countries get climate data into DHIS2 today.', [
            <>A DHIS2 app. It takes the data from <strong>Google Earth Engine</strong>.</>,
            <>Choose a dataset, such as ERA5-Land temperature or CHIRPS rainfall.</>,
            <>Choose the period type and the dates, the data element, and the org units.</>,
            <>Review and import. The data elements must be set up in DHIS2 first.</>,
        ]),
        pointsSlide(1, 'Open Geo Service', 'A new service that does the same job, run on your own server.', [
            <>It fetches climate and other data and <strong>keeps it on your server</strong>, for your country.</>,
            <>It adds up the values for each <strong>org unit</strong> and sends them to DHIS2.</>,
        ]),
        {
            title: 'The Climate App and Open Geo Service side by side',
            part: 1,
            steps: ROUTES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="The Climate App and Open Geo Service side by side" />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">Climate App</th><th scope="col">Open Geo Service</th></tr>
                        </thead>
                        <tbody>
                            {ROUTES.map((row, index) => (
                                <tr key={row.aspect} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>
                                    <th scope="row">{row.aspect}</th>
                                    <td>{row.climateApp}</td>
                                    <td>{row.geoService}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            ),
        },

        // Part 3: the steps in Open Geo Service, each with a demo placeholder ---------------------------------------
        section(2, 'How do you get from a dataset to values in DHIS2?'),
        pointsSlide(2, 'Who does these steps', 'Fetching data and setting up imports need operator access in Open Geo Service.', [
            <>Set up once, when the service is installed: the area it covers, and the connection to your DHIS2.</>,
            <>Also set up once: which org units to fetch from DHIS2, such as all districts.</>,
            <>The steps that follow need operator access. Ask who has it in your country.</>,
        ]),
        demoSlide(2, 'Sign in and find a data source', 'Open Geo Service: the Data sources page', [
            <>Sign in to the web page, if your service asks you to.</>,
            <><strong>ERA5-Land:</strong> temperature and rainfall, daily or monthly, and humidity, daily, from 1950.</>,
            <><strong>CHIRPS:</strong> rainfall, daily or monthly, in more detail.</>,
            <><strong>WorldPop:</strong> population, one value per year.</>,
        ]),
        demoSlide(2, 'Fetch the years you need', 'Open Geo Service: fetching a dataset for a range of dates', [
            <>Choose the start and the end date.</>,
            <>Start as far back as your case data.</>,
            <>The data is fetched for the whole area the service covers.</>,
        ]),
        demoSlide(2, 'Get your org units from DHIS2', 'Open Geo Service: org units fetched from DHIS2', [
            <>Fetch them, to get the latest org units and boundaries from DHIS2.</>,
            <>Each one keeps its DHIS2 id, so the values land on the right org unit.</>,
        ]),
        demoSlide(2, 'Set up a pipeline to DHIS2', 'Open Geo Service: the Pipelines page', [
            <>Choose the dataset and your org units.</>,
            <>Choose how values add up in each org unit: the <strong>mean</strong>, for temperature.</>,
            <>Choose the DHIS2 data element for each variable.</>,
            <>Run a <strong>dry run</strong> on a short range of dates: DHIS2 checks the values and stores nothing.</>,
            <>Go live, then <strong>Run once</strong> for all the dates you need.</>,
        ]),
        {
            title: 'Match the period of your case data',
            part: 2,
            content: () => (
                <>
                    <Heading title="Match the period of your case data" lede="Open Geo Service sends values for the dataset’s own period: daily or monthly." />
                    <Cards columns={2}>
                        <Card title="Monthly cases"><p>Choose a monthly dataset.</p></Card>
                        <Card title="Weekly cases"><p>Choose a daily dataset. DHIS2 analytics adds the days up to weeks: a sum for rainfall, an average for temperature.</p></Card>
                    </Cards>
                    {/* TODO(check): whether a pipeline that names a weekly DHIS2 data set refuses daily values (importing_to_dhis2.md checks the data set's period type). */}
                    <Note>The data element decides how DHIS2 adds up the days: set its aggregation type when you create it.</Note>
                </>
            ),
        },
        demoSlide(2, 'Check the values in DHIS2', 'DHIS2: the imported values for one org unit', [
            <>Look at one org unit over several years.</>,
            <>Look for gaps and values that look wrong.</>,
            <>Check that the periods match your case data.</>,
        ]),
        pointsSlide(2, 'Run the analytics tables', 'The Modeling App reads values through DHIS2 analytics.', [
            <>New values reach the Modeling App only after the analytics tables have been run.</>,
            <>Run them in the Data Administration app, or wait for the next scheduled run.</>,
        ]),
        ...quizSlides(2, 'The pipeline', PIPELINE_QUESTIONS),

        // Part 4: the Modeling App, ending on an evaluation read as in Sessions 1 to 3 ------------------------------
        section(3, 'How do you use the imported data in a model?'),
        demoSlide(3, 'Make a dataset in the Modeling App', 'Modeling App: the Datasets page', [
            <>Give it a name, the period type, the periods and the org units.</>,
            <>Add a column for the cases and one for each covariate, and choose the DHIS2 data item for each.</>,
            <>Use <strong>Check data</strong> to see that the model can use it.</>,
        ]),
        demoSlide(3, 'Start an evaluation', 'Modeling App: a new evaluation', [
            <>Choose the dataset you just made.</>,
            <>Choose the models, with a baseline model among them.</>,
            <>Click <strong>Start evaluation</strong>.</>,
        ]),
        {
            title: 'A dataset with temperature from Open Geo Service',
            part: 3,
            content: () => <DatasetOnChap />,
        },
        ...reuseSlides([backtestAgainstActual], 3),
        pointsSlide(3, 'Read it as in Sessions 1 to 3', undefined, [
            <>Compare the model with a <strong>baseline model</strong>: does the climate data help?</>,
            <>Look at the <strong>CRPS</strong>, and at the band in the plot.</>,
            <>With many models, remember <strong>selection bias</strong>: the best one looks better than it is.</>,
        ]),

        // Close: keeping data up to date as a next step, then what to remember ------------------------------------
        {
            title: 'Keeping the data up to date',
            part: 3,
            content: () => (
                <>
                    <Heading title="Keeping the data up to date" lede="For forecasts every week, new climate data has to keep coming in." />
                    <Cards columns={2}>
                        <Card title="Schedules"><p>Open Geo Service can fetch new data for a dataset at set times.</p></Card>
                        <Card title="Pipelines on update"><p>A pipeline can then send the new values to DHIS2 by itself.</p></Card>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Take home',
            part: 3,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            'Choose covariates from the disease, and check that the model can take them.',
                            'Import for the same org units, periods and years as your case data.',
                            'Open Geo Service: find the dataset, fetch it, set up a pipeline, dry run, go live.',
                            'Check the values in DHIS2 before you run a model on them.',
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
