import { Card, Cards, Heading, Note, Points, Reveal, SectionSlide, TitleSlide, Video, takeSlides, type Presentation } from '@learning-material/deck';
import { presentation as release20261117 } from '@learning-material/release-2026-11-17/slides';
import type { ReactNode } from 'react';

// Release notes for everything since the last Community of Practice post (15 September 2026: Modeling App 7.0 and
// chap-core 2.3), up to Modeling App 7.6 and chap-core 2.8. Signal review and response actions come from the 17 November
// deck, with their recordings. The other clips go in src/videos/ under the names used below; a slide shows "Recording
// to come" until its clip is there. How to record them: material/releases/RECORDING.md.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = 'What is new in Chap since September 2026';
const LABEL = 'Release notes';
const DATE = '17 November 2026';
const PARTS = ['Modeling App', 'chap-core', 'Around Chap'];

/** A change with a recording on the left and what to notice on the right, one point at a time. */
const Feature = ({ caption, src, points, step }: { caption: string; src?: string; points: ReactNode[]; step: number }) => (
    <div className="split split-wide">
        <Video src={src} caption={caption} />
        <div className="split-main">
            <Points items={points} step={step} />
        </div>
    </div>
);

export const presentation: Presentation = {
    slug: 'since-september-2026',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={`${LABEL}, ${DATE}`}
                    title={TITLE}
                    lede="Modeling App 7.1 to 7.6 and chap-core 2.4 to 2.8, and the work around them, since the last release post on 15 September."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'Overview',
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker="Overview" title="Since September" />
                    <Points
                        step={step}
                        items={[
                            <><strong>Datasets</strong> are imported once, checked, and reused for many backtests.</>,
                            <><strong>Benchmarks</strong> compare several models on one dataset, each against a baseline model.</>,
                            <><strong>Signals</strong>: what the Modeling App called alerts are now signals, set by signal policies and reviewed before they are used.</>,
                            <><strong>Baseline models</strong> are built into chap-core and scored next to your models.</>,
                            <><strong>Around Chap</strong>: a model marketplace, tools to run Chap, building blocks for apps, and webinars.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} />,
        },
        {
            title: 'Datasets you import once',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.2 and 7.4" title="Datasets you import once" lede="A new Datasets page. Import the data once, name each covariate, and use the dataset for as many backtests as you like." />
                    <Feature
                        step={step}
                        src={clip('datasets')}
                        caption="Creating a dataset and checking its data in the Modeling App"
                        points={[
                            <>Check data first: it shows which organisation units would be left out.</>,
                            <>The dataset page shows how complete the target and each covariate are, per period.</>,
                            <>The disease to forecast (the target) is set when the dataset is made. For another disease, make a new dataset.</>,
                            <>Start a backtest (Evaluate in the app) straight from a saved dataset.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Benchmarks: several models on one dataset',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.2" title="Benchmarks: several models on one dataset" lede="Under Evaluate, a Benchmarks page runs several models on the same dataset and the same backtest settings." />
                    <Feature
                        step={step}
                        src={clip('benchmark')}
                        caption="Running a benchmark of several models in the Modeling App"
                        points={[
                            <>Sort the models by any metric, and download the scores as CSV.</>,
                            <>Add models to a benchmark later.</>,
                            <>All backtest settings can be set, with Chap's defaults and an explanation of each.</>,
                            <>Lists of backtests and benchmarks can be filtered by dataset.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Comparing a model with a baseline model',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.4" title="Comparing a model with a baseline model" lede="A model is only worth using if it beats a simple baseline model. The app now shows that comparison directly." />
                    <Feature
                        step={step}
                        src={clip('baseline-comparison')}
                        caption="A backtest compared with a baseline model in the Modeling App"
                        points={[
                            <>Metrics are shown as improvement over a baseline model, in backtests and benchmarks.</>,
                            <>See a model's forecast next to the baseline model's, side by side.</>,
                            <>In settings, Modeling defaults picks the baseline model, which metrics to show and in what order.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Signal policies',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.3 and 7.4" title="Signal policies" lede="A signal policy sets the levels at which a forecast raises a signal. What was called alerts in the app is now called signals." />
                    <Feature
                        step={step}
                        src={clip('signal-policies')}
                        caption="Creating a signal policy and seeing its signals on a forecast"
                        points={[
                            <>Make a policy with several levels, each with its own colour, and attach it to a prediction setup.</>,
                            <>Forecast charts show the signals raised, the policy's thresholds, and can be filtered by level.</>,
                            <>Import the highest signal level into DHIS2, next to the predictions.</>,
                            <>A backtest shows how well a policy would have caught outbreaks, compared with a baseline model.</>,
                        ]}
                    />
                </>
            ),
        },
        ...takeSlides(release20261117, ['Reviewing the signals of a prediction run', 'Response actions on signal policy levels'], 0),
        {
            title: 'Following a prediction setup over time',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.2 to 7.5" title="Following a prediction setup over time" lede="A prediction setup now shows how its model does over time, and why a run failed." />
                    <Feature
                        step={step}
                        src={clip('monitoring')}
                        caption="Monitoring a prediction setup in the Modeling App"
                        points={[
                            <>Monitoring compares the model's results with a baseline model's, run after run.</>,
                            <>The latest input data shows how complete it is, per period and organisation unit.</>,
                            <>Running and failed runs are listed with their logs.</>,
                            <>A rejected run lists the climate data missing in each organisation unit.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Smaller changes in the Modeling App',
            part: 0,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker="Modeling App 7.1 to 7.6" title="Smaller changes in the Modeling App" />
                    <Points
                        step={step}
                        items={[
                            <>Model versions, links to their code and model authors are shown when you pick a model.</>,
                            <>A backtest is stopped before it runs if a model cannot forecast that far ahead.</>,
                            <>Download debug info for a job, to share when asking for help. Check it for data you cannot share first.</>,
                            <>Access tokens to Chap are now stored encrypted, on DHIS2 2.40.7, 2.41.4, 2.42 and newer. <strong>Enter saved tokens again</strong> after upgrading.</>,
                            <>Charts mark where a year starts, and nested pages have breadcrumbs.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={PARTS[1]} />,
        },
        {
            title: 'Baseline models built into chap-core',
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="chap-core 2.5 to 2.8" title="Baseline models built into chap-core" lede="Simple baseline models that use past cases only. They need no settings, and are scored next to your models in backtests." />
                    <Points
                        step={step}
                        items={[
                            <>Seasonal median, global median, persistence and seasonal shift persistence.</>,
                            <>They handle missing values in the data.</>,
                            <>From 2.8, global median and seasonal median take their spread only from values that were observed. The median forecast is the same. Compare backtests run after the update only with each other.</>,
                            <>A new metric, org unit ranking, checks whether a model gets the order of the organisation units right, by cases per person. It needs population in the dataset.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Speed, reliability and installing',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker="chap-core 2.4 to 2.8" title="Speed, reliability and installing" />
                    <Points
                        step={step}
                        items={[
                            <>Backtests, metrics and datasets with many facilities are faster to compute and load.</>,
                            <>Job logs include the model's own output, which helps when a model fails.</>,
                            <>A model that needs data the dataset does not have fails before it runs, with a clear message.</>,
                        ]}
                    />
                    <Note>For people who run Chap: <code>chap install</code> moved into <code>chap-admin</code>, and the Helm chart moved to its own repository, chap-kubernetes.</Note>
                </>
            ),
        },
        {
            title: 'Which versions go together',
            part: 1,
            content: () => (
                <>
                    <Heading title="Which versions go together" lede="A Modeling App version works with older chap-core and hides what it cannot use. chap-core 2.6 and newer need Modeling App 7.4 or newer, so upgrade the app first." />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col">Modeling App</th><th scope="col">Brings</th><th scope="col">Needs chap-core</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">7.2</th><td>Datasets, benchmarks, backtest settings</td><td>2.4</td></tr>
                            <tr><th scope="row">7.3</th><td>Signal policies, signals on charts, encrypted tokens</td><td>2.5</td></tr>
                            <tr><th scope="row">7.4</th><td>Comparing with a baseline model, target set per dataset</td><td>2.6</td></tr>
                            <tr><th scope="row">7.5</th><td>Monitoring a prediction setup</td><td>2.6</td></tr>
                            <tr><th scope="row">7.6</th><td>Signal review, response actions</td><td>2.8 for response actions</td></tr>
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={PARTS[2]} />,
        },
        {
            title: 'The Chap Model Marketplace',
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="chap-marketplace.dhis2.org" title="The Chap Model Marketplace" lede="A catalog of models that run in Chap, with who made them and how they score." />
                    <Feature
                        step={step}
                        src={clip('marketplace')}
                        caption="Browsing the Chap Model Marketplace"
                        points={[
                            <>Each model has a page with its authors, its version and how to add it to Chap.</>,
                            <>Verified means the version was checked to run in Chap. It says nothing about how good its forecasts are.</>,
                            <>Benchmarks score the models on the same data, next to a baseline model. A rough picture, not a guide to which model to choose.</>,
                            <>New since September: GHRmodel.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Tools for running Chap',
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Tools for running Chap" />
                    <Cards>
                        <Reveal step={step}>
                            <Card title="chap-devops">
                                <p>Start Chap, models, the Open Climate Service and DHIS2 together, on a laptop or a server. Mostly an internal tool for testing, not for production.</p>
                            </Card>
                            <Card title="chap-kubernetes">
                                <p>The Helm chart for running Chap on Kubernetes, now in its own repository.</p>
                            </Card>
                            <Card title="chap-checker">
                                <p>Checks that a DHIS2 instance and its Chap server work together, and warns when that changes. Now also checks Open Climate Service instances.</p>
                            </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Building blocks for apps',
            part: 2,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading kicker="chap-blocks" title="Building blocks for apps" lede="Charts, maps, tables and screens from the Modeling App, ready to use in other apps that show Chap results." />
                    <Feature
                        step={step}
                        src={clip('blocks-gallery')}
                        caption="The gallery of Chap's building blocks"
                        points={[
                            <>Try every block in the gallery at <a href="https://chap-sandbox.dhis2.org/blocks/">chap-sandbox.dhis2.org/blocks</a>.</>,
                            <>Early work, shared to get feedback on what other apps need.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Learning material and community',
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Learning material and community" />
                    <Points
                        step={step}
                        items={[
                            <>A weekly webinar series on Thursdays, from 12 November to 3 December, open to all DHIS2 implementers.</>,
                            <>Slides, guides and practice sets at <a href="https://chap-sandbox.dhis2.org/learning-material/">chap-sandbox.dhis2.org/learning-material</a>.</>,
                            <>User stories are in an open repository, <a href="https://github.com/dhis2-chap/user-stories">dhis2-chap/user-stories</a>. Add yours.</>,
                            <>Try Chap from the Demo button on <a href="https://chap.dhis2.org">chap.dhis2.org</a>.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Get the releases',
            part: 2,
            content: () => (
                <>
                    <Heading title="Get the releases" lede="The Modeling App from the DHIS2 App Hub, chap-core on your Chap server." />
                    <Cards columns={2}>
                        <Card title="Modeling App">
                            <p><a href="https://github.com/dhis2-chap/chap-frontend/releases">Release notes on GitHub</a></p>
                        </Card>
                        <Card title="chap-core">
                            <p><a href="https://github.com/dhis2-chap/chap-core/releases">Release notes on GitHub</a></p>
                        </Card>
                    </Cards>
                    <Note>Questions and feedback are welcome on the <a href="https://community.dhis2.org/">DHIS2 Community of Practice</a>.</Note>
                </>
            ),
        },
    ],
};
