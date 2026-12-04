import { Card, Cards, Feature, Heading, Note, Points, Reveal, TitleSlide, type Presentation } from '@learning-material/deck';
import './guide.css';

// How a prediction run's forecast and signals get onto a DHIS2 dashboard: the Modeling App's import page, then
// DHIS2's own charts, maps and dashboards. What the slides say about the import comes from chap-frontend v7.6.1
// (apps/modeling-app/src/components/PageContent/PredictionImport/) and chap-core v2.8.0, both released 17 November 2026.
// The clips and screenshots in src/videos/ and src/screenshots/ were recorded on a local DHIS2 2.42 with the Lao
// climate demo database and a local chap-core; a slide shows a placeholder until its file is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const SCREENSHOTS = import.meta.glob<string>('./screenshots/*.png', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];
const shot = (name: string): string | undefined => SCREENSHOTS[`./screenshots/${name}.png`];

const TITLE = 'Forecasts and signals on a DHIS2 dashboard';
const LABEL = 'Guide';
const PARTS = ['Into DHIS2', 'On a dashboard', 'What is supported'];

const STEPS = [
    { name: 'Create the data elements', where: 'DHIS2, once', text: 'Five for the forecast and one for the signals.' },
    { name: 'Import the prediction run', where: 'Modeling App', text: 'Each time a new prediction run is ready.' },
    { name: 'Run the analytics tables', where: 'DHIS2', text: 'Charts and maps show new values only after this.' },
    { name: 'Chart, map and dashboard', where: 'DHIS2', text: 'A chart of the forecast and a map of the signals.' },
];

/** The data elements the import page asks for, in the order of the forecast. */
const DATA_ELEMENTS = [
    { field: 'Quantile low', gets: 'The 10th percentile: the bottom of the 80% band.' },
    { field: 'Quantile mid low', gets: 'The 25th percentile: the bottom of the 50% band.' },
    { field: 'Median', gets: 'The median forecast.' },
    { field: 'Quantile mid high', gets: 'The 75th percentile: the top of the 50% band.' },
    { field: 'Quantile high', gets: 'The 90th percentile: the top of the 80% band.' },
    { field: 'Outbreak indicator', gets: 'Optional. A code for the signal level reached.' },
];

/** A screenshot with its caption, opening full size on click, or a placeholder until the file is in src/screenshots/. */
const Screenshot = ({ src, caption }: { src?: string; caption: string }) => (
    <figure className="screenshot">
        {src ? (
            <a href={src} target="_blank" rel="noreferrer" title="Open full size">
                <img src={src} alt={caption} />
            </a>
        ) : (
            <div className="screenshot-missing" role="img" aria-label={`Screenshot to come: ${caption}`}>Screenshot to come</div>
        )}
        <figcaption>{caption}</figcaption>
    </figure>
);

/** The four steps in a row, shown one at a time. */
const FourSteps = ({ step }: { step: number }) => (
    <div className="flow flow-4">
        {STEPS.flatMap((item, index) => {
            const hidden = index > step;
            const box = (
                <div key={item.name} className={hidden ? 'flow-step reveal-hidden' : 'flow-step'} aria-hidden={hidden || undefined}>
                    <p className="eyebrow">{item.where}</p>
                    <p><strong>{index + 1} {item.name}</strong></p>
                    <p>{item.text}</p>
                </div>
            );
            if (index === 0) return [box];
            const arrow = <span key={`${item.name}-arrow`} className={hidden ? 'flow-arrow reveal-hidden' : 'flow-arrow'} aria-hidden="true">→</span>;
            return [arrow, box];
        })}
    </div>
);

export const presentation: Presentation = {
    slug: 'signals-on-dhis2-dashboards',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={LABEL}
                    title={TITLE}
                    lede="Chap does not write to DHIS2 on its own. You import a prediction run from the Modeling App, then show it with DHIS2's own charts, maps and dashboards."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'From a prediction run to a dashboard',
            part: 0,
            steps: STEPS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="From a prediction run to a dashboard" />
                    <FourSteps step={step} />
                    <Note>
                        chap-core never writes to DHIS2. The Modeling App writes the values, from your browser and with your DHIS2
                        user. So you need to be allowed to add data values for the organisation units of the run, and to delete
                        them if the app is to clear old ones.
                    </Note>
                </>
            ),
        },
        {
            title: 'Six data elements to create first',
            part: 0,
            steps: DATA_ELEMENTS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        title="Six data elements to create first"
                        lede="Create them in the Maintenance app. The Modeling App does not create them, and every import needs all five forecast data elements."
                    />
                    <table className="data-elements">
                        <thead>
                            <tr><th scope="col">Field on the import page</th><th scope="col">What the data element gets</th></tr>
                        </thead>
                        <tbody>
                            {DATA_ELEMENTS.map((row, index) => (
                                <tr key={row.field} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>
                                    <th scope="row">{row.field}</th>
                                    <td>{row.gets}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <Note>
                        Save them as the prediction setup's default import mapping ("Edit setup" in the Modeling App), and the import
                        page fills them in for you.
                    </Note>
                </>
            ),
        },
        {
            title: 'Data element settings that matter',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Data element settings that matter" />
                    <div className="split split-wide">
                        <Screenshot src={shot('data-element')} caption="The outbreak indicator data element in the Maintenance app" />
                        <div className="split-main">
                            <Points
                                step={step}
                                items={[
                                    <>Value type <strong>Number</strong> and category combination <strong>None</strong>. Forecast values have decimals.</>,
                                    <>Tick <strong>Store zero data values</strong>, or DHIS2 drops every 0, the code for no signal too, and the import still reports success.</>,
                                    <>Aggregation type <strong>Max</strong> for the outbreak indicator, so codes are never added up.</>,
                                    <>No data set is needed, unless your DHIS2 requires one. In a data set, open future periods must cover the forecast.</>,
                                ]}
                            />
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: 'Importing a prediction run',
            part: 0,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading title="Importing a prediction run" />
                    <Feature
                        step={step}
                        src={clip('import-prediction')}
                        caption="Importing a prediction run into six data elements, on a demo database"
                        points={[
                            <>Under Predict, open the setup. In its Predictions table, open a finished run's menu and choose <strong>Import</strong>.</>,
                            <>Choose the five forecast data elements.</>,
                            <><strong>Use signal outputs</strong> is on: choose the outbreak indicator, or switch it off for the forecast only.</>,
                            <><strong>Clear previous values</strong>, ticked if you may delete data values, first deletes these data elements' values for about a year either side of the forecast. Use these data elements only for Chap.</>,
                            <><strong>Clear and import</strong> (or <strong>Import</strong>), then confirm. If anything fails, the app says so.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'What the outbreak indicator gets',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="What the outbreak indicator gets" lede="One value for each organisation unit and period of the run that has a threshold." />
                    <div className="split split-wide">
                        <Screenshot src={shot('signal-output')} caption="Signal output on the import page, with the codes of a signal policy" />
                        <div className="split-main">
                            <Points
                                step={step}
                                items={[
                                    <>With the signal policy the run was made with: the import code of the highest level reached, or the code for no signal (0 by default).</>,
                                    <>If the run had no signal policy: 1 or 0, from the threshold settings on the page. The endemic threshold field is optional.</>,
                                    <>Reviewing signals does not change it. The import works the levels out again from the forecast, so declined signals are imported too, and the codes can differ from the signals you reviewed.</>,
                                ]}
                            />
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: 'A chart of the forecast and a map of the signals',
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="A chart of the forecast and a map of the signals" />
                    <div className="split split-wide">
                        <Screenshot src={shot('dashboard')} caption="A line chart of the forecast and a map of the outbreak indicator, on a demo database" />
                        <div className="split-main">
                            <Points
                                step={step}
                                items={[
                                    <>Run the analytics tables first. For 0s to show, <strong>Include zero data values in analytics tables</strong> must be on (System Settings app).</>,
                                    <>Data Visualizer: a line chart of the cases, the median, Quantile low and Quantile high. The 80% band shows as two lines.</>,
                                    <>Pick the run's organisation units and periods as fixed periods. Added up, quantiles no longer give the median and the band.</>,
                                    <>Maps: a thematic layer of the outbreak indicator, with a legend from the Maintenance app that gives each code a colour.</>,
                                ]}
                            />
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: 'Putting them on a dashboard',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Putting them on a dashboard" />
                    <Feature
                        step={step}
                        src={clip('dashboard')}
                        caption="Adding the chart and the map to a new dashboard"
                        points={[
                            <>In the Dashboards app, add the saved chart and map, and save.</>,
                            <>Share the dashboard and its items with the people who need them.</>,
                            <>They need no access to Chap: the values are ordinary DHIS2 data.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'What is supported today',
            part: 2,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading title="What is supported today" />
                    <div className="supported">
                        <Cards columns={2}>
                            <Reveal step={step}>
                                <Card title="Supported">
                                    <ul>
                                        <li>Importing one finished prediction run at a time, by hand, in the Modeling App.</li>
                                        <li>The forecast as five data elements, and the signals as one outbreak indicator.</li>
                                        <li>All organisation units and periods of the run.</li>
                                        <li>DHIS2's own charts, maps and dashboards.</li>
                                    </ul>
                                </Card>
                                <Card title="Not supported">
                                    <ul>
                                        <li>Importing automatically after each prediction run.</li>
                                        <li>Importing only approved signals.</li>
                                        <li>Signals without the forecast, or a data element per signal level.</li>
                                        <li>Choosing organisation units or periods, or several runs at once.</li>
                                        <li>A published Chap plugin for DHIS2 dashboards.</li>
                                    </ul>
                                </Card>
                            </Reveal>
                        </Cards>
                    </div>
                    <Note>As of the Modeling App 7.6.1 and chap-core 2.8.0, released 17 November 2026.</Note>
                </>
            ),
        },
    ],
};
