import './code.css';
import './drivers.css';
import './shots.css';
import './results.css';
import type { ReactNode } from 'react';
import {
    Card,
    Cards,
    Feature,
    Goals,
    Heading,
    LiveJoin,
    LiveJoinedCount,
    LivePoll,
    Note,
    Points,
    Reveal,
    SectionSlide,
    shot,
    Takeaways,
    TitleSlide,
    Video,
    type Presentation,
    type Shot,
    type ShotPoint,
} from '@learning-material/deck';
import dhis2PersonalAccessTokens from './images/dhis2-personal-access-tokens.png';
import findDataSources from './images/find-data-sources.png';
import findPrecipitationIngest from './images/find-precipitation-ingest.png';
import findTemperatureIngest from './images/find-temperature-ingest.png';
import humidityIngest from './images/humidity-ingest.png';
import humiditySetupColumns from './images/humidity-setup-columns.png';
import dailyRangeSetupColumns from './images/daily-range-setup-columns.png';
import resultsHeader from './images/results-header.png';
import ogsHome from './images/ogs-home.png';
import climateAppDataSources from './images/climate-app-data-sources.png';
import ogsDataSources from './images/ogs-data-sources.png';
import pipelineDhis2 from './images/pipeline-dhis2.png';
import basicSetupColumns from './images/basic-setup-columns.png';
import basicSetupDecision from './images/basic-setup-decision.png';
import basicSetupEvaluate from './images/basic-setup-evaluate.png';
import pipelineInputs from './images/pipeline-inputs.png';
import pipelineRun from './images/pipeline-run.png';
import pipelineHumidityInputs from './images/pipeline-humidity-inputs.png';
import pipelineDailyRangeInputs from './images/pipeline-daily-range-inputs.png';
import pipelineUrbanInputs from './images/pipeline-urban-inputs.png';
import dailyRangeConfig from './images/daily-range-config.png';
import urbanConfig from './images/urban-config.png';
import findPopulationIngest from './images/find-population-ingest.png';
import urbanSetupColumn from './images/urban-setup-column.png';
import round1Row from './images/results-round-1.png';
import round2Row from './images/results-round-2.png';
import round3Row from './images/results-round-3.png';
import round4Row from './images/results-round-4.png';
import humiditySetupConfigure from './images/humidity-setup-configure.png';
import humidityConfig from './images/humidity-config.png';
import humidityIngestOpeneo from './images/humidity-ingest-openeo.png';
import openeoLogin from './images/openeo-login.png';
import humiditySetupDecision from './images/humidity-setup-decision.png';
import orgUnitsFetch from './images/org-units-fetch.png';
import { IntradayChart } from './IntradayChart';
// The quiz questions in ./questions are left out of the deck for now; add them back deliberately where they help.
import { FEEDBACK_QUESTIONS } from './questions';

// Session 4 of the webinar series, told as one experiment on real monthly dengue cases from Laos (climate-demo-dev):
// - Part 1, the simple setup of earlier sessions: mean temperature and rainfall. How it came into DHIS2 with the Climate
//   App, the same with Open Geo Service, and its results (round 1).
// - Part 2, round 2: what the literature says drives dengue, then the mean relative humidity added, step by step.
// - Part 3, round 3: why the lowest and highest of each day matter, added for temperature and humidity.
// - Part 4, round 4: the people living in urban areas, a yearly dataset made from WorldPop and land cover.
// - Part 5: what else to try, and keeping the data up to date.
// Each round ends with its row added to the same evaluation table.
//
// Sources: dengue and climate from Thomson and Mason (eds.), Climate Information for Public Health Action (Routledge
// 2018, open access), page numbers as printed, shown on the slides. Open Geo Service from its docs (dhis2/open-geo-service
// main, 1 Dec 2026: web_interface.md, workflows.md, importing_to_dhis2.md, plugins/rasters/era5_land_cds.yaml). The
// guided setup from the Modeling App (chap-frontend #355, GuidedSetupPage). The Climate App from dhis2/climate-app.
//
// Placeholders:
// - Demo slides use `Feature` without a recording: "Recording to come" until the clips or screenshots are made.
// - `RoundsTable` shows the rounds without scores until the backtests have run on climate-demo-dev and are saved with
//   `pnpm snapshot`. Never fill in scores by hand.

const TITLE = 'Getting data for modeling';
const LABEL = 'Session 4';
const SUMMARY = 'Using Open Geo Service';

export const PARTS = ['Open Geo Service', 'A basic dengue model', 'Dengue and humidity', 'Variation within a day', 'Urban environment', 'What next'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** A list revealed one point at a time. */
const pointsSlide = (part: number, title: string, lede: ReactNode, items: ReactNode[], kicker?: string): Slide => ({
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

/**
 * A step shown in the tool: a recording or screenshot (or the live demo) on the left, what to notice on the right.
 * `media` is one picture's caption, or named shots that points switch to with `shot('name', <>…</>)`.
 */
const demoSlide = <K extends string>(
    part: number,
    title: string,
    media: string | Record<K, Shot>,
    points: (ReactNode | ShotPoint<NoInfer<K>>)[],
): Slide => ({
    title,
    part,
    steps: points.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker="Demo" title={title} />
            {typeof media === 'string' ? (
                <Feature caption={media} points={points} step={step} />
            ) : (
                <Feature shots={media} points={points} step={step} />
            )}
        </>
    ),
});

/**
 * A step done through Open Geo Service's openEO API: the Python snippet on the left, what it does on the right. Each
 * snippet builds the same process graph as the batch job that made the dataset in the Laos instance (checked with
 * scripts/snippets.py there; the client only adds `spatial_extent: null`, the whole extent).
 */
const codeSlide = (part: number, title: string, code: string, points: ReactNode[]): Slide => ({
    title,
    part,
    steps: points.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker="Demo" title={title} />
            <div className="split split-wide">
                <pre className="code-snippet">{code}</pre>
                <div className="split-main">
                    <Points items={points} step={step} />
                </div>
            </div>
        </>
    ),
});

const MONTHLY_SNIPPET = `import openeo
connection = openeo.connect("http://localhost:9000")

daily = connection.load_collection(
    "era5land_relative_humidity_daily",
    temporal_extent=["2020-01-01", "2026-10-31"])

monthly = daily.aggregate_temporal_period("month", reducer="mean")

monthly.save_result("Zarr", options={
    "dataset_id": "era5land_relative_humidity_monthly_mean",
    "period_type": "monthly",
    "publish": True,
}).create_job().start()`;

const CONNECTION_SNIPPET = `dhis2_connections:
  - id: climate-demo-dev
    url: https://climate.im.dhis2.org/climate-demo-dev
    token_env: DHIS2_IMPORT_TOKEN`;

const TEMPLATE_SNIPPET = `- id: provinces
  name: Provinces (DHIS2 level 2)
  source_url: https://climate.im.dhis2.org/climate-demo-dev
  id_property: id
  provider: dhis2
  params:
    connection: climate-demo-dev
    level: 2`;

const LOWEST_HIGHEST_SNIPPET = `names = ["temperature_daily_min", "temperature_daily_max",
         "relative_humidity_daily_min",
         "relative_humidity_daily_max"]

for name in names:
    daily = connection.load_collection(f"era5land_{name}",
        temporal_extent=["2020-01-01", "2026-10-31"])
    monthly = daily.aggregate_temporal_period("month", reducer="mean")
    monthly.save_result("Zarr", options={
        "dataset_id": f"era5land_{name}_monthly_mean",
        "period_type": "monthly",
        "publish": True,
    }).create_job().start()`;

const URBAN_SNIPPET = `import openeo
connection = openeo.connect("http://localhost:9000")

land_cover = connection.load_collection(
    "esacci_landcover_class_yearly",
    temporal_extent=["2022-01-01", "2022-12-31"])
land_cover = land_cover.reduce_dimension("t", reducer="first")

people = connection.load_collection(
    "worldpop_population_global2_100m",
    temporal_extent=["2020-01-01", "2026-12-31"])

not_urban = land_cover.resample_cube_spatial(people, method="near") != 190
urban_people = people.mask(not_urban, replacement=0)

urban_people.save_result("Zarr", options={
    "dataset_id": "worldpop_urban_population_yearly",
    "period_type": "yearly",
    "publish": True,
    "range": [0, "max"],
}).create_job().start()`;

const BOOK = <>Thomson and Mason (eds.), <em>Climate Information for Public Health Action</em></>;

/**
 * Rows of Table 2.2, "Climate sensitive infectious diseases", in Thomson and Mason (eds.), Climate Information for
 * Public Health Action, Routledge 2018, open access (CC BY-NC-ND 4.0), https://doi.org/10.4324/9781315115603. Copied
 * word for word; the columns for type of pathogen and epidemic potential are left out.
 */
const DRIVERS = [
    {
        disease: 'Malaria',
        transmission: 'Vector-borne',
        pathogen: 'Plasmodium sp.',
        by: 'Mosquitoes, Anopheles sp.',
        drivers: 'Rainfall, humidity, temperature, surface water puddles, river margins, irrigation, altitude, NDVI',
    },
    {
        disease: 'Dengue and Dengue Hemorrhagic Fever',
        transmission: 'Vector-borne',
        pathogen: 'Flavivirus',
        by: 'Mosquitoes, Aedes sp.',
        drivers: 'Temperature, rainfall, humidity',
        focus: true,
    },
    {
        disease: 'Cholera',
        transmission: 'Water-borne',
        pathogen: 'Vibrio cholerae',
        by: 'Faecal/oral route and filth flies',
        drivers: 'Water and air temperature, water depth, rainfall and conductivity, algal blooms, flooding, sunlight, SST',
    },
];

/** The table with the dengue row highlighted and the others dimmed. */
const DriversTable = () => (
    <>
        <table className="drivers-table">
            <thead>
                <tr><th scope="col">Disease</th><th scope="col">Transmission</th><th scope="col">Pathogen</th><th scope="col">Spread by</th><th scope="col">Climatic or environmental drivers</th></tr>
            </thead>
            <tbody>
                {DRIVERS.map(row => (
                    <tr key={row.disease} className={row.focus ? 'drivers-focus' : 'drivers-dim'}>
                        <th scope="row">{row.disease}</th>
                        <td>{row.transmission}</td>
                        <td><em>{row.pathogen}</em></td>
                        <td>{row.by}</td>
                        <td>{row.drivers}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="drivers-source">From Table 2.2 in M. C. Thomson and S. J. Mason (eds.), <em>Climate Information for Public Health Action</em>, Routledge, 2018. Open access.</p>
    </>
);

/** A table of one row per climate variable, revealed one row at a time. */
const VariableTable = ({ step, header, rows }: { step: number; header: string; rows: { variable: string; text: string }[] }) => (
    <>
        <table className="drivers-table">
            <thead>
                <tr><th scope="col" /><th scope="col">{header}</th></tr>
            </thead>
            <tbody>
                {rows.map((row, index) => (
                    <tr key={row.variable} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>
                        <th scope="row">{row.variable}</th>
                        <td>{row.text}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="drivers-source">{BOOK}, pages as shown.</p>
    </>
);

/**
 * Round 2: how humidity affects dengue. Section 4.2.3 (p. 67) and the lag between rains and cases (p. 47).
 */
const HUMIDITY = [
    { variable: 'Mosquito survival', text: 'In dry air, water evaporates faster, and mosquitoes may not survive (p. 67).' },
    { variable: 'Timing of cases', text: 'How long after the rains the cases come depends on temperature and humidity (p. 47).' },
];

/** Round 3: why the detail within a day matters. The thermal response curve (p. 47), Figure 4.3 and Box 4.3 (pp. 69-70), section 4.2.3 (p. 67). */
const WITHIN_A_DAY = [
    { variable: 'Temperature', text: 'Mosquitoes and the virus each have a lowest, an optimal and a highest temperature for developing (p. 47).' },
    { variable: 'Humidity', text: 'Humidity varies during the day (pp. 69–70). The driest hours are when mosquitoes may not survive (p. 67).' },
];

/**
 * The rounds of the experiment, from simple to more detailed: each one a configured model with these covariates.
 * TODO(decide): whether a round 5 adds a rainfall index such as SPI.
 */
const ROUNDS: { round: string; covariates: string; row?: string }[] = [
    { round: 'Round 1', covariates: 'The simple setup: mean temperature and rainfall', row: round1Row },
    { round: 'Round 2', covariates: 'Round 1, with the mean relative humidity', row: round2Row },
    { round: 'Round 3', covariates: 'Round 2, with the lowest and highest of each day for temperature and relative humidity', row: round3Row },
    { round: 'Round 4', covariates: 'Round 3, with the urban population', row: round4Row },
];

/**
 * One row per round: the round, then its model run's row as the Modeling App shows it on the round's benchmark
 * (climate-demo-dev), under the table's column header. The last round is revealed at step 1 when `reveal` is set.
 */
const RoundsResults = ({ rounds, step, reveal }: { rounds: number; step: number; reveal: boolean }) => (
    <>
        <div className="round-rows">
            <span />
            <img src={resultsHeader} alt="Modeling App: the benchmark's columns, CRPS to Coverage 10-90" />
            {ROUNDS.slice(0, rounds).map((row, index) => {
                const hidden = reveal && index === rounds - 1 && step < 1;
                const className = hidden ? 'reveal-hidden' : undefined;
                return [
                    <strong key={`${row.round}-name`} className={className} aria-hidden={hidden || undefined}>{row.round}</strong>,
                    row.row ? (
                        <img key={`${row.round}-row`} src={row.row} className={className} aria-hidden={hidden || undefined}
                            alt={`Modeling App: the scores of ${row.round}`} />
                    ) : (
                        <span key={`${row.round}-row`} className={className ? `round-missing ${className}` : 'round-missing'}>
                            Scores to come
                        </span>
                    ),
                ];
            })}
        </div>
        {ROUNDS.slice(0, rounds).some(row => !row.row) && (
            <Note>Placeholder: the scores come from the evaluation on Chap, once it has run.</Note>
        )}
    </>
);

/** The results slide that ends each round: the earlier rounds, then this round's row. */
const resultsSlide = (part: number, title: string, rounds: number): Slide => ({
    title,
    part,
    steps: rounds > 1 ? 1 : 0,
    content: ({ step }) => (
        <>
            <Heading title={title} lede="Dengue in Laos, every month. Compared with seasonal shift persistence: positive is better." />
            <RoundsResults rounds={rounds} step={step} reveal={rounds > 1} />
        </>
    ),
});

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
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="Today" title="By the end of this session you will…" />
                    <Goals
                        step={step}
                        items={[
                            <>Be able to follow the steps in Open Geo Service from a data source to values in DHIS2.</>,
                            <>Know how to modify or combine data sources to make new datasets.</>,
                            <>Know how to give new covariates to a model in the decision support setup of the Modeling App.</>,
                        ]}
                    />
                </>
            ),
        },

        // Part 1: Open Geo Service, what it is and how to set it up -----------------------------------------------------
        section(0, 'Overview and quickstart'),
        pointsSlide(0, 'What Open Geo Service does', 'Runs on your own server, for your country.', [
            <>It fetches climate and other data and <strong>keeps it on your server</strong>.</>,
            <>You can <strong>pull</strong> data on demand, through your own apps or code.</>,
            <>
                You can <strong>transform</strong> the data and ask for complex analyses.
                <ul>
                    <li>Builds on <strong>openEO</strong>, an open standard and tools for processing geospatial data – similar to Google Earth Engine.</li>
                </ul>
            </>,
            <>It can also <strong>push</strong> data to DHIS2 and other systems, with a value for each <strong>org unit</strong>.</>,
            <>It can be <strong>protected by authentication</strong>, so your climate data and your DHIS2 data stay safe.</>,
        ]),
        // Screenshots: the Climate App's list of datasets to import (climate-demo-dev), and the Laos instance's Data sources.
        {
            title: 'Same data as the Climate App',
            part: 0,
            content: () => (
                <>
                    <Heading title="Same data as the Climate App" />
                    <div className="split" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
                        <Video src={climateAppDataSources} caption="Climate App: the datasets to import" />
                        <Video src={ogsDataSources} caption="Open Geo Service: the Data sources page" />
                    </div>
                </>
            ),
        },
        pointsSlide(0, 'Set up Open Geo Service', <>Step by step: <a href="https://dhis2.github.io/open-geo-service/setup_guide/" target="_blank" rel="noreferrer">dhis2.github.io/open-geo-service/setup_guide</a></>, [
            <><strong>Install it</strong> on a server, with <code>uv</code> or Docker.</>,
            <>
                <strong>Set your country</strong> in <code>geoservice.yaml</code>:
                <ul>
                    <li><code>bbox</code>: the box around the country</li>
                    <li><code>country_code</code>: such as <code>LAO</code></li>
                </ul>
            </>,
            <>
                <strong>Register with the data providers</strong> that need an account, and add their keys:
                <ul>
                    <li><u>Copernicus Climate Data Store</u>: daily temperature, humidity and rain, heat stress and land cover</li>
                    <li><u>Earth Data Hub</u>: monthly temperature and rain (faster), and elevation</li>
                    <li><u>Copernicus Data Space</u>: how green the vegetation is (NDVI)</li>
                </ul>
            </>,
            <><strong>Start it</strong> by typing <code>uv run geoservice</code>, then open <code>http://localhost:9000</code> in your browser.</>,
        ]),
        {
            title: 'Open Geo Service for Laos',
            part: 0,
            content: () => (
                <>
                    <Heading title="Open Geo Service for Laos" />
                    <Video src={ogsHome} caption="Open Geo Service: the Overview page of the Laos instance" />
                </>
            ),
        },

        // Part 2: the setup of earlier sessions, its data through Open Geo Service, and its results (round 1) ---------
        section(1, 'Setting up the data in Open Geo Service'),
        {
            title: 'The setup from previous sessions',
            part: 1,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading title="The setup from previous sessions" lede="Dengue monthly case data for Laos." />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            {[
                                <Card key="climate" title="Climate"><p>The <strong>mean temperature</strong> and the <strong>total rainfall</strong> of each month.</p></Card>,
                                <Card key="population" title="Exposure"><p>The <strong>population</strong> of each org unit.</p></Card>,
                            ]}
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        // Screenshots of the Laos instance (headless Edge, 1440 x 900 at 1.5x).
        demoSlide(1, 'Find temperature, rainfall and population', {
            search: { src: findDataSources, caption: 'Open Geo Service: the Data sources page, searched for ERA5-Land' },
            ingest: { src: findTemperatureIngest, caption: 'Open Geo Service: monthly temperature, with the dates to fetch' },
            precipitation: { src: findPrecipitationIngest, caption: 'Open Geo Service: monthly precipitation, the same dates' },
            population: { src: findPopulationIngest, caption: 'Open Geo Service: yearly population from WorldPop, the same years' },
        }, [
            shot('search', <><strong>ERA5-Land</strong> has temperature and rainfall for every month, from 1950.</>),
            shot('ingest', <>Choose the start and the end date: as far back as your case data.</>),
            shot('precipitation', <>Fetch both. They are kept on your server.</>),
            shot('population', <><strong>WorldPop</strong> has the population of every year: fetch it the same way.</>),
        ]),
        // The token screenshot is from DHIS2's User Profile app user guide (dhis2/user-profile-app, PR #1605, merged
        // 26 Nov 2026: docs/user/resources/images/personal_access_tokens/manage_tokens.png, the Sierra Leone demo). The
        // YAML is the Laos instance's own (the template without its description and providers), the page a screenshot.
        demoSlide(1, 'Get your org units from DHIS2', {
            token: { src: dhis2PersonalAccessTokens, caption: 'DHIS2 User Profile: Personal access tokens (from the DHIS2 docs)' },
            connection: { content: <pre className="code-snippet code-snippet-large">{CONNECTION_SNIPPET}</pre>, caption: 'geoservice.yaml on the server' },
            template: { content: <pre className="code-snippet code-snippet-large">{TEMPLATE_SNIPPET}</pre>, caption: 'plugins/vectors/provinces.yaml' },
            fetch: { src: orgUnitsFetch, caption: 'Open Geo Service: the provinces, fetched from DHIS2' },
        }, [
            shot('token', <>In DHIS2, under your profile, create a <strong>personal access token</strong>.</>),
            shot('connection', <>On the server, <strong>add your DHIS2 connection and token</strong>: the address in <code>geoservice.yaml</code>, the token as an environment variable.</>),
            shot('template', <><strong>Create a vector dataset</strong> template in <code>plugins/vectors/</code> that fetches org units from the DHIS2 connection.</>),
            shot('fetch', <>Restart the server, open the provinces under <strong>Data sources</strong> and press <strong>Fetch</strong>.</>),
        ]),
        // Screenshots of the ogs-temperature pipeline on the Laos instance: its edit form and its page.
        demoSlide(1, 'Pipeline to push to DHIS2', {
            inputs: { src: pipelineInputs, caption: 'Open Geo Service: a pipeline takes the monthly temperature and the provinces' },
            dhis2: { src: pipelineDhis2, caption: 'Open Geo Service: the DHIS2 data element that gets the values' },
            run: { src: pipelineRun, caption: 'Open Geo Service: dry run passed, live, and one run delivered' },
        }, [
            shot('inputs', <>Choose the dataset, your org units and the <strong>mean</strong> in each.</>),
            shot('dhis2', <>Choose the DHIS2 <strong>data element</strong>. It has to exist in DHIS2 first.</>),
            shot('run', <>Check with a <strong>dry run</strong>, go live, then <strong>Run once</strong> for your dates.</>),
        ]),
        // Screenshots of the Webinar S4 setup in the Modeling App's decision support setup (climate-demo-dev); the
        // columns are the user's own screenshot of the same setup, without the humidity row.
        demoSlide(1, 'The simple setup in the Modeling App', {
            setup: { src: basicSetupDecision, caption: 'Modeling App: the setup, monthly, 2020 to 2024' },
            columns: { src: basicSetupColumns, caption: 'Modeling App: the cases, population, rainfall and mean temperature' },
            evaluate: { src: basicSetupEvaluate, caption: 'Modeling App: CHAP-EWARS evaluated as it is' },
        }, [
            shot('setup', <>Start a <strong>new setup</strong>.</>),
            shot('columns', <>Add the <strong>columns</strong>.</>),
            shot('evaluate', <><strong>Evaluate</strong> CHAP-EWARS: it reads rainfall and temperature by default.</>),
        ]),
        resultsSlide(1, 'Results of the simple setup', 1),

        // Part 3, round 2: what the literature says, then the mean relative humidity added ---------------------------
        section(2, 'Does adding humidity help the model?'),
        {
            title: 'Climate and environmental drivers',
            part: 2,
            content: () => (
                <>
                    <Heading title="Climate and environmental drivers" lede="Start from the disease: what drives it tells you which covariates to look for." />
                    <DriversTable />
                </>
            ),
        },
        {
            title: 'How humidity affects dengue',
            part: 2,
            content: () => (
                <>
                    <Heading title="How humidity affects dengue" lede="Humidity is the amount of water vapour in the air (p. 67)." />
                    <VariableTable step={HUMIDITY.length} header="What the book says" rows={HUMIDITY} />
                </>
            ),
        },
        demoSlide(2, 'Fetch relative humidity from ERA5-Land', {
            ingest: { src: humidityIngest, caption: 'Open Geo Service: daily relative humidity, with the dates to fetch' },
            openeo: { src: humidityIngestOpeneo, caption: 'Open Geo Service: the openEO editor, in the menu' },
        }, [
            <>Open Geo Service works out relative humidity from ERA5-Land’s hourly temperature and dewpoint, from 1950.</>,
            shot('openeo', <>It comes for <strong>every day</strong>, not every month.</>),
        ]),
        // The openEO Web Editor, opened from the Laos instance's menu. TODO(screenshot): the process as a diagram in the
        // editor's Visual Model, in place of the code.
        demoSlide(2, 'Transforming daily humidity to monthly', {
            login: { src: openeoLogin, caption: 'openEO Web Editor: log in to your Open Geo Service' },
            process: { content: <pre className="code-snippet">{MONTHLY_SNIPPET}</pre>, caption: 'The process: the mean of each month' },
        }, [
            <>Open the <strong>openEO editor</strong> from the menu and log in. Without a login set up, proceed without logging in.</>,
            shot('process', <><code>aggregate_temporal_period</code>, a standard openEO process, makes the <strong>mean of each month</strong>.</>),
            <>The result is a new dataset, saved and published on the server.</>,
        ]),
        demoSlide(2, 'Pipeline to push to DHIS2', {
            inputs: { src: pipelineHumidityInputs, caption: 'Open Geo Service: a pipeline for the monthly humidity' },
        }, [
            <>A pipeline as for temperature, with the <strong>monthly humidity</strong> dataset.</>,
            <>Then run the analytics tables in DHIS2.</>,
        ]),
        demoSlide(2, 'Add humidity in the Modeling App', {
            setup: { src: humiditySetupDecision, caption: 'Modeling App: a new setup, monthly, 2020 to 2024' },
            columns: { src: humiditySetupColumns, caption: 'Modeling App: the cases and the covariates, with humidity' },
            configure: { src: humiditySetupConfigure, caption: 'Modeling App: Evaluate, with Set your own configuration…' },
            covariate: { src: humidityConfig, caption: 'Modeling App: the covariates of the configuration' },
        }, [
            shot('setup', <>Start a <strong>new setup</strong>.</>),
            shot('columns', <>Add a <strong>humidity</strong> column.</>),
            shot('configure', <><strong>Set your own configuration</strong>.</>),
            shot('covariate', <>Keep rainfall and mean temperature, and add <strong>humidity</strong>.</>),
        ]),
        resultsSlide(2, 'Results with humidity', 2),

        // Part 4, round 3: the lowest and highest of each day ------------------------------------------------------
        section(3, 'Do the lowest and highest of each day help the model?'),
        // Hourly ERA5-Land for one grid cell, read with Open Geo Service's plugins (custom-data in presentation.yaml).
        {
            title: 'One week in Vientiane Capital',
            part: 3,
            content: () => (
                <>
                    <Heading title="One week in Vientiane Capital" lede="Each hour from ERA5-Land for one grid cell, 9 to 15 May 2024, with the daily values Open Geo Service makes from them." />
                    <IntradayChart step={1} />
                </>
            ),
        },
        {
            title: 'Why the lowest and highest of each day',
            part: 3,
            steps: WITHIN_A_DAY.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Why the lowest and highest of each day" lede="The same monthly mean can come from very different days." />
                    <VariableTable step={step} header="What a monthly mean hides" rows={WITHIN_A_DAY} />
                </>
            ),
        },
        // The same steps as round 2, shown once: the monthly means as one loop (the batch jobs that made them,
        // scripts/derive_monthly.ps1 in the Laos instance).
        demoSlide(3, 'Fetch the lowest and highest of each day', {
            monthly: { content: <pre className="code-snippet">{LOWEST_HIGHEST_SNIPPET}</pre>, caption: 'A monthly mean of each, through the openEO API' },
        }, [
            <>Four datasets: the lowest and the highest temperature of each day, and the same for relative humidity.</>,
            <>Compute monthly means from the daily values, as for humidity: one loop for all four.</>,
        ]),
        demoSlide(3, 'Pipeline to push to DHIS2', {
            inputs: { src: pipelineDailyRangeInputs, caption: 'Open Geo Service: a pipeline for the lowest temperature of each day' },
        }, [
            <>A pipeline for each of the <strong>four</strong> monthly datasets.</>,
            <>Each sends to a new data element in DHIS2.</>,
        ]),
        demoSlide(3, 'Add them in the Modeling App', {
            columns: { src: dailyRangeSetupColumns, caption: 'Modeling App: columns for the lowest and highest of each day' },
            config: { src: dailyRangeConfig, caption: 'Modeling App: the covariates of the configuration' },
        }, [
            <>Add the same covariates as before.</>,
            shot('config', <>Then add <strong>min and max</strong> for temperature and humidity.</>),
        ]),
        resultsSlide(3, 'Results with the lowest and highest of each day', 3),

        // Part 5, round 4: the people living in urban areas ----------------------------------------------------------
        // worldpop_urban_population_yearly in the Laos instance (scripts/derive_urban.ps1): WorldPop with every cell that
        // ESA CCI land cover 2022 does not class as urban set to 0. Its sum per province matches aggregate_spatial_classes.
        section(4, 'Does the urban population help the model?'),
        // Thomson and Mason (eds.): Aedes in towns and water containers (p. 190), urban heat islands (p. 101).
        pointsSlide(4, 'Why towns matter for dengue', undefined, [
            <>Aedes mosquitoes are common in <strong>towns and cities</strong>, and breed in water containers (p. 190).</>,
            <>Cities are on average 1 to 3 °C <strong>warmer</strong> than the land around them, most of all at night (p. 101).</>,
            <>We capture this by counting only the people living in <strong>urban areas</strong>, leaving out the rural population.</>,
        ]),
        codeSlide(4, 'Make an urban population dataset', URBAN_SNIPPET, [
            <><strong>Land cover</strong> marks the urban areas (class 190). <strong>WorldPop</strong> counts the people in each 100 m cell.</>,
            <>Land cover ends in 2022, so the urban areas as mapped in 2022 are used for every year.</>,
            <>Put land cover on WorldPop’s grid, keep the people in urban cells, and set the rest to 0.</>,
            <>The result is a new dataset for <strong>every year</strong>, run once through the API like the monthly means.</>,
        ]),
        demoSlide(4, 'Pipeline to push to DHIS2', {
            inputs: { src: pipelineUrbanInputs, caption: 'Open Geo Service: a pipeline for the urban population' },
        }, [
            <>A pipeline with the <strong>sum</strong> in each org unit, not the mean: people add up.</>,
            <>It sends to a <strong>yearly</strong> data element in DHIS2.</>,
        ]),
        demoSlide(4, 'Add it in the Modeling App', {
            column: { src: urbanSetupColumn, caption: 'Modeling App: a column for the urban population' },
            config: { src: urbanConfig, caption: 'Modeling App: the covariates of the configuration' },
        }, [
            <>Add the same covariates as before.</>,
            shot('config', <>Then add <strong>urban population</strong>.</>),
        ]),
        resultsSlide(4, 'Results with the urban population', 4),

        // Part 6: what else to try, keeping the data up to date, and the close --------------------------------------
        section(5, 'What else could you try?'),
        pointsSlide(5, 'An example, not a dengue model', undefined, [
            <>Today showed a <strong>simple flow</strong>, not how to model dengue.</>,
            <>The results are <strong>not an accurate analysis</strong> of dengue in Laos. Choosing covariates and building a good model is a more complex job for modelers.</>,
            <>What it shows: how <strong>Open Geo Service</strong> gets the data you need, and how it reaches the <strong>Modeling App</strong>.</>,
        ]),
        // Thomson and Mason (eds.): elevation in malaria planning (p. 94), immunity (p. 47), control efforts and travel
        // (pp. 33-34).
        {
            title: 'More you can try',
            part: 5,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading title="More you can try" lede="Get creative: compute your own datasets with the openEO processes that come with Open Geo Service." />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            {[
                                <Card key="geo" title="More from Open Geo Service">
                                    <ul>
                                        <li><strong>Degree days</strong> and a <strong>rainfall index</strong> such as SPI, made through the API like the monthly mean.</li>
                                        <li><strong>Elevation</strong> works mostly through temperature, which the model already has. It is used to plan malaria control.</li>
                                    </ul>
                                </Card>,
                                <Card key="beyond" title="Beyond climate">
                                    <ul>
                                        <li><strong>Immunity:</strong> how many people have already had the infection shapes each epidemic.</li>
                                        <li><strong>Vector control</strong> and other control efforts, which also follow the seasons.</li>
                                        <li><strong>Travel</strong>, which brings the virus to new places.</li>
                                    </ul>
                                </Card>,
                            ]}
                        </Reveal>
                    </Cards>
                    <p className="drivers-source">{BOOK}, pages 33, 34, 47 and 94.</p>
                </>
            ),
        },
        pointsSlide(5, 'Keeping the data up to date', 'For forecasts every month, new climate data has to keep coming in.', [
            <><strong>Schedules</strong> automate pulling new data into Open Geo Service.</>,
            <><strong>Pipelines</strong> automate sending it on to DHIS2, after each update.</>,
        ]),
        {
            title: 'Take home',
            part: 5,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            'Identify covariates for the disease based on domain experts and literature.',
                            'Import for the same org units, months and years as your case data.',
                            'If existing data does not match what you need, transform data using openEO or create your own plugins.',
                            'Set up pipelines to push the data to DHIS2.',
                            'Start simple, add detail one round at a time in one evaluation, and compare with the baseline models.',
                        ]}
                    />
                </>
            ),
        },
        // Phones join here for the feedback: the deck has no quizzes before it.
        {
            title: 'Your feedback',
            part: 5,
            live: FEEDBACK_QUESTIONS,
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading kicker="Before you go" title="Your feedback" lede="Scan the code and answer two short questions." />
                        <Note>Anonymous: no name is saved. On a laptop, open the link we paste in the chat.</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },
        ...FEEDBACK_QUESTIONS.map((question, index): Slide => ({
            title: `Your feedback ${index + 1}`,
            part: 5,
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
