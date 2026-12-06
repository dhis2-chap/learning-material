import { Card, Cards, Feature, Heading, i18n, N_, Note, Points, Reveal, rich, SectionSlide, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as release20261117 } from '@learning-material/release-2026-11-17/slides';

// Release notes for everything since the last Community of Practice post (15 September 2026: Modeling App 7.0 and
// chap-core 2.3), up to Modeling App 7.6 and chap-core 2.8. Signal review and response actions come from the 17 November
// deck, with their recordings. The other clips go in src/videos/ under the names used below; a slide shows "Recording
// to come" until its clip is there. How to record them: material/releases/RECORDING.md.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = N_('What is new in Chap since September 2026');
const LABEL = N_('Release notes');
const DATE = N_('17 November 2026');
// chap-core is a name: it stays as it is.
const PARTS = [N_('Modeling App'), 'chap-core', N_('Around Chap')];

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
                    eyebrow={i18n.t('{{label}}, {{date}}', { label: i18n.t(LABEL), date: i18n.t(DATE) })}
                    title={i18n.t(TITLE)}
                    lede={i18n.t('Modeling App 7.1 to 7.6 and chap-core 2.4 to 2.8, and the work around them, since the last release post on 15 September.')}
                    parts={PARTS.map(part => i18n.t(part))}
                />
            ),
        },
        {
            title: N_('Overview'),
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Overview')} title={i18n.t('Since September')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Datasets</strong> are imported once, checked, and reused for many backtests.')),
                            rich(i18n.t('<strong>Benchmarks</strong> compare several models on one dataset, each against a baseline model.')),
                            rich(i18n.t('<strong>Signals</strong>: what the Modeling App called alerts are now signals, set by signal policies and reviewed before they are used.')),
                            rich(i18n.t('<strong>Baseline models</strong> are built into chap-core and scored next to your models.')),
                            rich(i18n.t('<strong>Around Chap</strong>: a model marketplace, tools to run Chap, building blocks for apps, and webinars.')),
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} />,
        },
        {
            title: N_('Datasets you import once'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.2 and 7.4')} title={i18n.t('Datasets you import once')} lede={i18n.t('A new Datasets page. Import the data once, name each covariate, and use the dataset for as many backtests as you like.')} />
                    <Feature
                        step={step}
                        src={clip('datasets')}
                        caption={i18n.t('Creating a dataset and checking its data in the Modeling App')}
                        points={[
                            i18n.t('Check data first: it shows which organisation units would be left out.'),
                            i18n.t('The dataset page shows how complete the target and each covariate are, per period.'),
                            i18n.t('The disease to forecast (the target) is set when the dataset is made. For another disease, make a new dataset.'),
                            i18n.t('Start a backtest (Evaluate in the app) straight from a saved dataset.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Benchmarks: several models on one dataset'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.2')} title={i18n.t('Benchmarks: several models on one dataset')} lede={i18n.t('Under Evaluate, a Benchmarks page runs several models on the same dataset and the same backtest settings.')} />
                    <Feature
                        step={step}
                        src={clip('benchmark')}
                        caption={i18n.t('Running a benchmark of several models in the Modeling App')}
                        points={[
                            i18n.t('Sort the models by any metric, and download the scores as CSV.'),
                            i18n.t('Add models to a benchmark later.'),
                            i18n.t("All backtest settings can be set, with Chap's defaults and an explanation of each."),
                            i18n.t('Lists of backtests and benchmarks can be filtered by dataset.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Comparing a model with a baseline model'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.4')} title={i18n.t('Comparing a model with a baseline model')} lede={i18n.t('A model is only worth using if it beats a simple baseline model. The app now shows that comparison directly.')} />
                    <Feature
                        step={step}
                        src={clip('baseline-comparison')}
                        caption={i18n.t('A backtest compared with a baseline model in the Modeling App')}
                        points={[
                            i18n.t('Metrics are shown as improvement over a baseline model, in backtests and benchmarks.'),
                            i18n.t("See a model's forecast next to the baseline model's, side by side."),
                            i18n.t('In settings, Modeling defaults picks the baseline model, which metrics to show and in what order.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Signal policies'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.3 and 7.4')} title={i18n.t('Signal policies')} lede={i18n.t('A signal policy sets the levels at which a forecast raises a signal. What was called alerts in the app is now called signals.')} />
                    <Feature
                        step={step}
                        src={clip('signal-policies')}
                        caption={i18n.t('Creating a signal policy and seeing its signals on a forecast')}
                        points={[
                            i18n.t('Make a policy with several levels, each with its own colour, and attach it to a prediction setup.'),
                            i18n.t("Forecast charts show the signals raised, the policy's thresholds, and can be filtered by level."),
                            i18n.t('Import the highest signal level into DHIS2, next to the predictions.'),
                            i18n.t('A backtest shows how well a policy would have caught outbreaks, compared with a baseline model.'),
                        ]}
                    />
                </>
            ),
        },
        ...takeSlides(release20261117, ['Reviewing the signals of a prediction run', 'Response actions on signal policy levels'], 0),
        {
            title: N_('Following a prediction setup over time'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.2 to 7.5')} title={i18n.t('Following a prediction setup over time')} lede={i18n.t('A prediction setup now shows how its model does over time, and why a run failed.')} />
                    <Feature
                        step={step}
                        src={clip('monitoring')}
                        caption={i18n.t('Monitoring a prediction setup in the Modeling App')}
                        points={[
                            i18n.t("Monitoring compares the model's results with a baseline model's, run after run."),
                            i18n.t('The latest input data shows how complete it is, per period and organisation unit.'),
                            i18n.t('Running and failed runs are listed with their logs.'),
                            i18n.t('A rejected run lists the climate data missing in each organisation unit.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Smaller changes in the Modeling App'),
            part: 0,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Modeling App 7.1 to 7.6')} title={i18n.t('Smaller changes in the Modeling App')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Model versions, links to their code and model authors are shown when you pick a model.'),
                            i18n.t('A backtest is stopped before it runs if a model cannot forecast that far ahead.'),
                            i18n.t('Download debug info for a job, to share when asking for help. Check it for data you cannot share first.'),
                            rich(i18n.t('Access tokens to Chap are now stored encrypted, on DHIS2 2.40.7, 2.41.4, 2.42 and newer. <strong>Enter saved tokens again</strong> after upgrading.')),
                            i18n.t('Charts mark where a year starts, and nested pages have breadcrumbs.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} />,
        },
        {
            title: N_('Baseline models built into chap-core'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('chap-core 2.5 to 2.8')} title={i18n.t('Baseline models built into chap-core')} lede={i18n.t('Simple baseline models that use past cases only. They need no settings, and are scored next to your models in backtests.')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Seasonal median, global median, persistence and seasonal shift persistence.'),
                            i18n.t('They handle missing values in the data.'),
                            i18n.t('From 2.8, global median and seasonal median take their spread only from values that were observed. The median forecast is the same. Compare backtests run after the update only with each other.'),
                            i18n.t('A new metric, org unit ranking, checks whether a model gets the order of the organisation units right, by cases per person. It needs population in the dataset.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Speed, reliability and installing'),
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('chap-core 2.4 to 2.8')} title={i18n.t('Speed, reliability and installing')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Backtests, metrics and datasets with many facilities are faster to compute and load.'),
                            i18n.t("Job logs include the model's own output, which helps when a model fails."),
                            i18n.t('A model that needs data the dataset does not have fails before it runs, with a clear message.'),
                        ]}
                    />
                    <Note>{rich(i18n.t('For people who run Chap: <code>chap install</code> moved into <code>chap-admin</code>, and the Helm chart moved to its own repository, chap-kubernetes.'))}</Note>
                </>
            ),
        },
        {
            title: N_('Which versions go together'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Which versions go together')} lede={i18n.t('A Modeling App version works with older chap-core and hides what it cannot use. chap-core 2.6 and newer need Modeling App 7.4 or newer, so upgrade the app first.')} />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col">{i18n.t('Modeling App')}</th><th scope="col">{i18n.t('Brings')}</th><th scope="col">{i18n.t('Needs chap-core')}</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">7.2</th><td>{i18n.t('Datasets, benchmarks, backtest settings')}</td><td>2.4</td></tr>
                            <tr><th scope="row">7.3</th><td>{i18n.t('Signal policies, signals on charts, encrypted tokens')}</td><td>2.5</td></tr>
                            <tr><th scope="row">7.4</th><td>{i18n.t('Comparing with a baseline model, target set per dataset')}</td><td>2.6</td></tr>
                            <tr><th scope="row">7.5</th><td>{i18n.t('Monitoring a prediction setup')}</td><td>2.6</td></tr>
                            <tr><th scope="row">7.6</th><td>{i18n.t('Signal review, response actions')}</td><td>{i18n.t('2.8 for response actions')}</td></tr>
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={i18n.t(PARTS[2])} />,
        },
        {
            title: N_('The Chap Model Marketplace'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={'chap-marketplace.dhis2.org'}
                        title={i18n.t('The Chap Model Marketplace')}
                        lede={i18n.t('A catalog of models that run in Chap, with who made them and how they score.')}
                    />
                    <Feature
                        step={step}
                        src={clip('marketplace')}
                        caption={i18n.t('Browsing the Chap Model Marketplace')}
                        points={[
                            i18n.t('Each model has a page with its authors, its version and how to add it to Chap.'),
                            i18n.t('Verified means the version was checked to run in Chap. It says nothing about how good its forecasts are.'),
                            i18n.t('Benchmarks score the models on the same data, next to a baseline model. A rough picture, not a guide to which model to choose.'),
                            i18n.t('New since September: GHRmodel.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Tools for running Chap'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Tools for running Chap')} />
                    <Cards>
                        <Reveal step={step}>
                            <Card title={'chap-devops'}>
                                <p>{i18n.t('Start Chap, models, the Open Climate Service and DHIS2 together, on a laptop or a server. Mostly an internal tool for testing, not for production.')}</p>
                            </Card>
                            <Card title={'chap-kubernetes'}>
                                <p>{i18n.t('The Helm chart for running Chap on Kubernetes, now in its own repository.')}</p>
                            </Card>
                            <Card title={'chap-checker'}>
                                <p>{i18n.t('Checks that a DHIS2 instance and its Chap server work together, and warns when that changes. Now also checks Open Climate Service instances.')}</p>
                            </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Building blocks for apps'),
            part: 2,
            steps: 1,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={'chap-blocks'}
                        title={i18n.t('Building blocks for apps')}
                        lede={i18n.t('Charts, maps, tables and screens from the Modeling App, ready to use in other apps that show Chap results.')}
                    />
                    <Feature
                        step={step}
                        src={clip('blocks-gallery')}
                        caption={i18n.t("The gallery of Chap's building blocks")}
                        points={[
                            rich(i18n.t('Try every block in the gallery at <link/>.'), { link: <a href="https://chap-sandbox.dhis2.org/blocks/">{'chap-sandbox.dhis2.org/blocks'}</a> }),
                            i18n.t('Early work, shared to get feedback on what other apps need.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Learning material and community'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Learning material and community')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('A weekly webinar series on Thursdays, from 12 November to 3 December, open to all DHIS2 implementers.'),
                            rich(i18n.t('Slides, guides and practice sets at <link/>.'), { link: <a href="https://chap-sandbox.dhis2.org/learning-material/">{'chap-sandbox.dhis2.org/learning-material'}</a> }),
                            rich(i18n.t('User stories are in an open repository, <link/>. Add yours.'), { link: <a href="https://github.com/dhis2-chap/user-stories">{'dhis2-chap/user-stories'}</a> }),
                            rich(i18n.t('Try Chap from the Demo button on <link/>.'), { link: <a href="https://chap.dhis2.org">{'chap.dhis2.org'}</a> }),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Get the releases'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Get the releases')} lede={i18n.t('The Modeling App from the DHIS2 App Hub, chap-core on your Chap server.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Modeling App')}>
                            <p><a href="https://github.com/dhis2-chap/chap-frontend/releases">{i18n.t('Release notes on GitHub')}</a></p>
                        </Card>
                        <Card title={'chap-core'}>
                            <p><a href="https://github.com/dhis2-chap/chap-core/releases">{i18n.t('Release notes on GitHub')}</a></p>
                        </Card>
                    </Cards>
                    <Note>
                        {rich(i18n.t('Questions and feedback are welcome on the <link>DHIS2 Community of Practice</link>.'), {
                            link: <a href="https://community.dhis2.org/" />,
                        })}
                    </Note>
                </>
            ),
        },
    ],
};
