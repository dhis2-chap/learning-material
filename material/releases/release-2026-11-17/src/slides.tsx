import { Card, Cards, Feature, Heading, i18n, N_, Note, Points, Reveal, rich, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';

// Release notes for one release: a slide per change people will notice, each with a short screen recording from the
// Modeling app where there is something to see. Drop the clips in src/videos/ under the names used below
// (signal-review.mp4, response-actions.mp4); a slide shows a placeholder until its clip is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = N_('What is new in the Modeling app 7.6 and chap-core 2.8');
const LABEL = N_('Release notes');
const DATE = N_('17 November 2026');
// chap-core is a name: it stays as it is.
const PARTS = [N_('Modeling app'), 'chap-core', N_('Around Chap')];

export const presentation: Presentation = {
    slug: 'release-2026-11-17',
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
                            rich(i18n.t('<strong>Review signals</strong> of a prediction run: approve or decline them per organisation unit.')),
                            rich(i18n.t('<strong>Response actions</strong>: each level of a signal policy can say what to do when it is reached.')),
                            rich(i18n.t('<strong>Baseline models</strong> have a new spread around the same median forecast.')),
                            rich(i18n.t('<strong>A new metric</strong> checks whether a model ranks the organisation units right.')),
                            rich(i18n.t('<strong>Speed and reliability</strong>: quicker backtest results, and fewer jobs that fail late.')),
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
            title: N_('Reviewing the signals of a prediction run'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Reviewing the signals of a prediction run')} lede={i18n.t('A run with signals now shows how many wait for review, with a Review signals button.')} />
                    <Feature
                        step={step}
                        src={clip('signal-review')}
                        caption={i18n.t('Reviewing the signals of one prediction run in the Modeling app')}
                        points={[
                            i18n.t('Approve or decline the signals of one organisation unit, or reset a decision. The table shows who decided.'),
                            i18n.t('Decide for many at once: select all, or by signal level. Only pending signals can be selected.'),
                            i18n.t("Open a row to see the forecast that raised the signal, with the policy's thresholds."),
                            i18n.t('Above the table: how well the policy did in its evaluation, with a link to it.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Response actions on signal policy levels'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Response actions on signal policy levels')} lede={i18n.t('Each level of a signal policy can now say what to do when it is reached.')} />
                    <Feature
                        step={step}
                        src={clip('response-actions')}
                        caption={i18n.t('Adding a response action to a level of a signal policy')}
                        points={[
                            i18n.t('Add the action when you create or edit a policy. Clear the field to remove it.'),
                            i18n.t('In signal review, opening an organisation unit shows the action of each level it reached.'),
                            i18n.t("Signals always show the level's current action, also signals raised before it was added."),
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
            title: N_('A new spread for the baseline models'),
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('A new spread for the baseline models')}
                        lede={i18n.t("A baseline's forecast is a set of samples. Before, many fell between the values that were observed. Now the samples come from those values themselves.")}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('The median forecast is the same as before. Only the spread around it changes.'),
                            i18n.t('In global median and seasonal median, each observed value is used about equally often: five observations are each used 20 times.'),
                            i18n.t('Scores that use the whole forecast, such as CRPS, can differ from backtests run before the release. Compare new backtests with new ones.'),
                        ]}
                    />
                    <Note>{i18n.t('New versions: global median 3, seasonal median 3, persistence 3, seasonal shift persistence 2.')}</Note>
                </>
            ),
        },
        {
            title: N_('A metric for ranking organisation units'),
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('A metric for ranking organisation units')}
                        lede={i18n.t('Org unit ranking: does the model put the organisation units with the most cases per person at the top?')}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('For each period and horizon, it compares the order of the forecasts with the order of what happened, from 1 (same order) to −1 (reversed).'),
                            i18n.t('It ranks cases per person, so a large organisation unit does not come first just for being large.'),
                            i18n.t('It needs a population feature in the dataset. Without one, the metric is left out.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Speed and reliability'),
            part: 1,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Speed and reliability')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Backtest results and metrics are computed and stored faster.'),
                            i18n.t('Observed cases load faster for datasets with many facilities.'),
                            i18n.t('Long requests hold up other requests less, and the number of API workers can be set per server.'),
                            i18n.t('A model that needs a covariate the dataset does not have now fails before it runs, with a clear message.'),
                            i18n.t('Debug bundles can be downloaded for cancelled and successful jobs too, not only failed ones.'),
                        ]}
                    />
                    <Note>{i18n.t('For people who deploy Chap: the Helm chart and Kubernetes files are no longer part of chap-core.')}</Note>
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
            title: N_('Other work in the sprint'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Other work in the sprint')} />
                    <Cards>
                        <Reveal step={step}>
                        <Card title={'chap-blocks'}>
                            <p>{i18n.t("The gallery of Chap's building blocks for apps is deployed with every change, so anyone can try them.")}</p>
                        </Card>
                        <Card title={'chap-devops'}>
                            <p>{i18n.t('A benchmark that measures how a Chap server copes with larger datasets, more API workers and a second user. An internal tool, not for production.')}</p>
                        </Card>
                        <Card title={i18n.t('Learning material')}>
                            <p>{i18n.t('The first webinar, on models, baseline models and metrics, with slides and a practice set to try afterwards.')}</p>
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
                    <Heading title={i18n.t('Get the release')} lede={i18n.t('Update the Modeling app from the DHIS2 App Hub, and chap-core on your Chap server.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Modeling app 7.6')}>
                            <p><a href="https://github.com/dhis2-chap/chap-frontend/releases">{i18n.t('Release notes on GitHub')}</a></p>
                        </Card>
                        <Card title={'chap-core 2.8'}>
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
