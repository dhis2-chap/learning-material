import { Card, Cards, Feature, Heading, i18n, N_, Note, Points, Reveal, rich, SectionSlide, shot, TitleSlide, type Presentation } from '@learning-material/deck';

// Release notes for the Modeling App 7.7 and chap-core 2.9: a slide per change people will notice, with a short
// recording or screenshot from the Modeling App where there is something to see. Recordings live in src/videos/,
// screenshots in src/screenshots/ (see ../RECORDING.md); a slide shows a placeholder until its file is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const SCREENSHOTS = import.meta.glob<string>('./screenshots/*.png', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];
const screenshot = (name: string): string | undefined => SCREENSHOTS[`./screenshots/${name}.png`];

const TITLE = N_('What is new in the Modeling App 7.7 and chap-core 2.9');
const LABEL = N_('Release notes');
const DATE = N_('7 December 2026');
// chap-core is a name: it stays as it is.
const PARTS = [N_('Modeling App'), 'chap-core', N_('Around Chap')];

const MARKETPLACE = 'https://chap-marketplace.dhis2.org';
const CLIMATE_HEALTH_DATA = 'https://github.com/dhis2/climate-health-data';
const GEOSERVICE_DOCS = 'https://dhis2.github.io/open-geo-service/';

export const presentation: Presentation = {
    slug: 'release-2026-12-07',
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
                    lede={i18n.t('What changed in the last sprint, and what it means for you.')}
                    parts={PARTS.map(part => i18n.t(part))}
                />
            ),
        },
        {
            title: N_('In this release'),
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Overview')} title={i18n.t('In this release')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Decision support setup</strong> (experimental): from DHIS2 data to a prediction setup in three steps.')),
                            rich(i18n.t("<strong>Selection bias</strong>: how much of the best model's lead is expected to be luck.")),
                            rich(i18n.t('<strong>Several configurations</strong> of a modeling package in one evaluation, and automatic tuning.')),
                            rich(i18n.t('<strong>Masked ranges</strong>: leave out periods that do not reflect normal transmission.')),
                            rich(i18n.t('<strong>Named API tokens</strong> in chap-core, each with a tier that sets what it may do.')),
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
            title: N_('The decision support setup'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('The decision support setup')}
                        lede={i18n.t('A new, experimental path in the Modeling App from DHIS2 data to a prediction setup, in three steps.')}
                    />
                    <Feature
                        step={step}
                        src={clip('decision-support-overview')}
                        caption={i18n.t('Turning on the decision support setup, and its overview')}
                        points={[
                            i18n.t('Off by default: turn it on under Settings, Experimental features. This needs the F_CHAP_MODELING_APP authority and applies to every user.'),
                            i18n.t('The overview lists your setups and the stage each one is at.'),
                            i18n.t('It is new and will change. Tell us what works and what does not.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Step 1: the decision and its data'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Step 1: the decision and its data')} lede={i18n.t('Start by saying what the predictions should help decide.')} />
                    <Feature
                        step={step}
                        src={clip('decision-and-data')}
                        caption={i18n.t('Starting a new decision support setup and importing its data')}
                        points={[
                            i18n.t('Name the decision, then choose the target data to predict.'),
                            i18n.t('Then the periods, the organisation units and the covariates, and import the data.'),
                            i18n.t('The step then shows the data, how complete it is, and where values are missing.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Step 2: evaluate, and compare forecasts'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Step 2: evaluate, and compare forecasts')} />
                    <Feature
                        step={step}
                        src={clip('evaluate-step')}
                        caption={i18n.t('The Evaluate step: the evaluation table, two forecasts side by side, and the selection bias')}
                        points={[
                            i18n.t('Choose the modeling packages to evaluate. The baseline models are evaluated as well, so you can see whether a model beats them.'),
                            i18n.t('The backtest parameters are saved with the first evaluation and then stay the same, so every model is compared on the same splits.'),
                            i18n.t('Compare forecasts opens two models side by side under the evaluation table.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Step 3: create the prediction setup'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Step 3: create the prediction setup')} />
                    <Feature
                        step={step}
                        src={clip('create-prediction-setup')}
                        caption={i18n.t('Choosing a model and creating a prediction setup from the decision support setup')}
                        points={[
                            i18n.t('Choose a model. The step asks whether it is good enough: does it beat a simple baseline, and what did it predict compared with what happened?'),
                            i18n.t('If you want, add a signal policy and choose where in DHIS2 to send the forecasts.'),
                            i18n.t('Name it and create the prediction setup.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_("How much of the best model's lead is luck"),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t("How much of the best model's lead is luck")}
                        lede={i18n.t('When several models are evaluated, the one with the best score usually looks a little better than it is.')}
                    />
                    <Feature
                        step={step}
                        shots={{
                            benchmark: {
                                src: screenshot('selection-bias'),
                                caption: i18n.t('The selection bias under the table of a benchmark'),
                            },
                        }}
                        points={[
                            i18n.t('Chap draws the splits again 2,000 times, without running any model again, and counts how often another model comes out best.'),
                            i18n.t('It needs chap-core 2.9, two or more models and enough splits. The evaluation forms now warn when there are too few.'),
                            i18n.t('Marked experimental, on the Benchmarks page and in the decision support setup. The estimate is rough.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Several configurations of a modeling package in one evaluation'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Several configurations of a modeling package in one evaluation')} />
                    <Feature
                        step={step}
                        src={clip('new-evaluation')}
                        caption={i18n.t('Choosing modeling packages and their configurations for a new evaluation')}
                        points={[
                            i18n.t('Choose modeling packages, then one or more configurations of each: saved, set there, or Tune automatically (experimental).'),
                            i18n.t('Tuning tries several configurations and evaluates the best as a new configured model.'),
                            i18n.t('It needs chap-core 2.9 and a modeling package that says which options to try. None that come with chap-core do yet.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Masked ranges'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Masked ranges')}
                        lede={i18n.t('Leave out disease cases from periods that do not reflect normal transmission, such as an outbreak response or a reporting gap, so models do not learn from them.')}
                    />
                    <Feature
                        step={step}
                        src={clip('masked-ranges')}
                        caption={i18n.t('Adding a masked range to a new dataset')}
                        points={[
                            i18n.t('Add one or more ranges when you create a dataset with {{column}} as its target, each with a start, an end and an optional name.', { column: 'disease_cases' }),
                            i18n.t('Disease cases in these ranges are left empty. The data in DHIS2 is not changed.'),
                            i18n.t('An evaluation will not run if a masked range falls in the periods it checks forecasts against.'),
                            i18n.t('The dataset page lists its masked ranges.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Evaluations start from a saved dataset'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Evaluations start from a saved dataset')}
                        lede={i18n.t('The form that imported DHIS2 data for one evaluation is gone. Create the dataset first, then evaluate on it.')}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('New evaluation starts with the dataset. A dataset’s menu also has New evaluation.'),
                            i18n.t('Create new based on… keeps the dataset of the evaluation you copy.'),
                            i18n.t('Baseline models are no longer offered when you choose models. Chap runs them with every evaluation.'),
                        ]}
                    />
                    <Note>{i18n.t('Training material that shows the Import from DHIS2 tab of the evaluation form needs updating.')}</Note>
                </>
            ),
        },
        {
            title: N_('Faster with many organisation units'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Faster with many organisation units')} lede={i18n.t('Work at facility level, with hundreds or thousands of organisation units, is faster and less likely to time out.')} />
                    <Feature
                        step={step}
                        shots={{
                            progress: {
                                src: screenshot('import-progress'),
                                caption: i18n.t('Checking the data of a dataset at facility level, in batches'),
                            },
                        }}
                        points={[
                            i18n.t('Dataset checks, imports and prediction runs fetch DHIS2 data in batches of 200 organisation units, and show how far they are.'),
                            i18n.t('Creating a dataset reuses the data its check already fetched.'),
                            i18n.t('Prediction charts load observed cases as you scroll, and only for the two years they show.'),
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
                    <Heading title={i18n.t('Smaller changes in the Modeling App')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('The datasets list shows only imported datasets, and the Origin filter is gone.'),
                            i18n.t('A prediction setup has View model settings next to its model.'),
                            i18n.t('The settings page and other shared parts, until now always in English, are translated.'),
                            i18n.t('The dataset import form and the evaluation forms no longer lag.'),
                            i18n.t('The menu shows Update available when a newer Modeling App or chap-core is out. Settings says how to update.'),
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
            title: N_('Named API tokens, tiers and permissions'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Named API tokens, tiers and permissions')}
                        lede={i18n.t('A Chap server can now give each client its own token, with a tier that decides what it may do.')}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Built-in tiers: viewer reads results, analyst also runs evaluations and predictions but cannot delete, approve signals or change signal policies, admin may do everything.'),
                            i18n.t('Every route that is not public needs one permission, such as read:predictions. The API docs show it for each route.'),
                            i18n.t('Chap records which token created each dataset, evaluation and prediction.'),
                            i18n.t('Without tokens nothing changes. CHAP_API_TOKEN keeps working, as an admin token.'),
                        ]}
                    />
                    <Note>{i18n.t('Tokens are listed in a new settings file, chap-server.yml. Set its path in CHAP_CONFIG. Environment variables still work.')}</Note>
                </>
            ),
        },
        {
            title: N_('New in the chap-core API'),
            part: 1,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('New in the chap-core API')} lede={i18n.t('For people who build on Chap or script against it.')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('The selection bias of a benchmark, and automatic tuning of a modeling package, which the Modeling App uses.'),
                            i18n.t('A dataset can be uploaded as Parquet files: the observations, and the locations as GeoParquet or GeoJSON.'),
                            i18n.t('Observed cases can be asked for a range of periods.'),
                            i18n.t('Text chap-core sends, such as metric descriptions and plot titles, can be translated, and the Modeling App asks for the user’s DHIS2 language. No translations are in this release yet.'),
                            i18n.t('The Chap team’s terms and their definitions are served at /v1/terminology.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Before you upgrade chap-core'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Before you upgrade chap-core')} lede={i18n.t('For people who run a Chap server or call its API.')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('With Docker Compose, a SERVICEKIT_REGISTRATION_KEY in .env now reaches chap-core and is enforced: every model service must register with it. Without one any service can register, so set one.'),
                            i18n.t('A refused request (401) has a new body, with an id, a code and a message. Clients that read the old text need updating.'),
                            i18n.t('Saving a configuration with unknown or wrong options for a chapkit modeling package is now refused, with a message naming the option.'),
                            i18n.t('Running a backtest straight from posted data is deprecated. Import a dataset first, then run the backtest on it.'),
                        ]}
                    />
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
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('The Chap Model Marketplace')} />
                    <Feature
                        step={step}
                        shots={{
                            marketplace: {
                                src: screenshot('marketplace'),
                                caption: i18n.t('Verified models on the Chap Model Marketplace, with their licenses'),
                            },
                        }}
                        points={[
                            i18n.t('Two new verified models: MSTL + AutoARIMA, for small, noisy, seasonal data, and Timestral, a ready-trained, general-purpose model tested on monthly data.'),
                            i18n.t('Every model shows its license, or No license when its code grants none.'),
                            rich(i18n.t('Models whose code has not been reviewed are listed apart, as unverified. There are none yet. See <link>the marketplace</link>.'), {
                                link: <a href={MARKETPLACE} />,
                            }),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('GeoService, coming in its next release'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('GeoService, coming in its next release')}
                        lede={i18n.t('Open Geo Service (GeoService) prepares climate and other data for DHIS2 and Chap. This is on its main branch, not yet in a release.')}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Sign in with a DHIS2 account (DHIS2 2.42 or later) or your organisation’s login, and let only named people read a dataset.'),
                            i18n.t('Table datasets, such as values from a CSV file, can be sent to DHIS2 after each change.'),
                            i18n.t('The data can be kept in an S3 bucket and read straight from it.'),
                            i18n.t('Precipitation will be stored as a total in mm, not as a daily rate. Check thresholds and models that expect a rate.'),
                        ]}
                    />
                    <Note>
                        {rich(i18n.t('Read more in <link>the GeoService documentation</link>.'), { link: <a href={GEOSERVICE_DOCS} /> })}
                    </Note>
                </>
            ),
        },
        {
            title: N_('Other work in the sprint'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Other work in the sprint')} />
                    <Cards>
                        <Reveal step={step}>
                            <Card title={i18n.t('Data')}>
                                <p>
                                    {rich(i18n.t('An experimental monthly malaria dataset for 27 districts of Malawi, 2005 to 2023, with climate covariates, in <link>climate-health-data</link>.'), {
                                        link: <a href={CLIMATE_HEALTH_DATA} />,
                                    })}
                                </p>
                            </Card>
                            <Card title={'chap-blocks'}>
                                <p>{i18n.t('New blocks for apps: a benchmark table, a signal review table, charts for comparing models and a dataset builder.')}</p>
                            </Card>
                            <Card title={i18n.t('Learning material')}>
                                <p>{i18n.t('Now in French and Portuguese, not yet reviewed. Every presentation can be downloaded as PDF or PowerPoint.')}</p>
                            </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Get the release'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('Get the release')} lede={i18n.t('Update the Modeling App from the DHIS2 App Hub, and chap-core on your Chap server.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Modeling App 7.7')}>
                            <p><a href="https://github.com/dhis2-chap/chap-frontend/releases">{i18n.t('Release notes on GitHub')}</a></p>
                        </Card>
                        <Card title={'chap-core 2.9'}>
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
