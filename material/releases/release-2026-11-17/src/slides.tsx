import { Card, Cards, Heading, Note, Points, Reveal, SectionSlide, TitleSlide, Video, type Presentation } from '@learning-material/deck';
import type { ReactNode } from 'react';

// Release notes for one release: a slide per change people will notice, each with a short screen recording from the
// Modeling app where there is something to see. Drop the clips in src/videos/ under the names used below
// (signal-review.mp4, response-actions.mp4); a slide shows a placeholder until its clip is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = 'What is new in the Modeling app 7.6 and chap-core 2.8';
const LABEL = 'Release notes';
const DATE = '17 November 2026';
const PARTS = ['Modeling app', 'chap-core', 'Around Chap'];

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
    slug: 'release-2026-11-17',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={`${LABEL}, ${DATE}`} title={TITLE} lede="What changed in the last sprint, and what it means for you." parts={PARTS} />,
        },
        {
            title: 'In this release',
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading kicker="Overview" title="In this release" />
                    <Points
                        step={step}
                        items={[
                            <><strong>Review signals</strong> of a prediction run: approve or decline them per organisation unit.</>,
                            <><strong>Response actions</strong>: each level of a signal policy can say what to do when it is reached.</>,
                            <><strong>Baseline models</strong> have a new spread around the same median forecast.</>,
                            <><strong>A new metric</strong> checks whether a model ranks the organisation units right.</>,
                            <><strong>Speed and reliability</strong>: quicker backtest results, and fewer jobs that fail late.</>,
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
            title: 'Reviewing the signals of a prediction run',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="Reviewing the signals of a prediction run" lede="A run with signals now shows how many wait for review, with a Review signals button." />
                    <Feature
                        step={step}
                        src={clip('signal-review')}
                        caption="Reviewing the signals of one prediction run in the Modeling app"
                        points={[
                            <>Approve or decline the signals of one organisation unit, or reset a decision. The table shows who decided.</>,
                            <>Decide for many at once: select all, or by signal level. Only pending signals can be selected.</>,
                            <>Open a row to see the forecast that raised the signal, with the policy's thresholds.</>,
                            <>Above the table: how well the policy did in its evaluation, with a link to it.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Response actions on signal policy levels',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Response actions on signal policy levels" lede="Each level of a signal policy can now say what to do when it is reached." />
                    <Feature
                        step={step}
                        src={clip('response-actions')}
                        caption="Adding a response action to a level of a signal policy"
                        points={[
                            <>Add the action when you create or edit a policy. Clear the field to remove it.</>,
                            <>In signal review, opening an organisation unit shows the action of each level it reached.</>,
                            <>Signals always show the level's current action, also signals raised before it was added.</>,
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
            title: 'A new spread for the baseline models',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="A new spread for the baseline models" lede="A baseline's forecast is a set of samples. Before, many fell between the values that were observed. Now the samples come from those values themselves." />
                    <Points
                        step={step}
                        items={[
                            <>The median forecast is the same as before. Only the spread around it changes.</>,
                            <>In global median and seasonal median, each observed value is used about equally often: five observations are each used 20 times.</>,
                            <>Scores that use the whole forecast, such as CRPS, can differ from backtests run before the release. Compare new backtests with new ones.</>,
                        ]}
                    />
                    <Note>New versions: global median 3, seasonal median 3, persistence 3, seasonal shift persistence 2.</Note>
                </>
            ),
        },
        {
            title: 'A metric for ranking organisation units',
            part: 1,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="A metric for ranking organisation units" lede="Org unit ranking: does the model put the organisation units with the most cases per person at the top?" />
                    <Points
                        step={step}
                        items={[
                            <>For each period and horizon, it compares the order of the forecasts with the order of what happened, from 1 (same order) to −1 (reversed).</>,
                            <>It ranks cases per person, so a large organisation unit does not come first just for being large.</>,
                            <>It needs a population feature in the dataset. Without one, the metric is left out.</>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'Speed and reliability',
            part: 1,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading title="Speed and reliability" />
                    <Points
                        step={step}
                        items={[
                            <>Backtest results and metrics are computed and stored faster.</>,
                            <>Observed cases load faster for datasets with many facilities.</>,
                            <>Long requests hold up other requests less, and the number of API workers can be set per server.</>,
                            <>A model that needs a covariate the dataset does not have now fails before it runs, with a clear message.</>,
                            <>Debug bundles can be downloaded for cancelled and successful jobs too, not only failed ones.</>,
                        ]}
                    />
                    <Note>For people who deploy Chap: the Helm chart and Kubernetes files are no longer part of chap-core.</Note>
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
            title: 'Other work in the sprint',
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="Other work in the sprint" />
                    <Cards>
                        <Reveal step={step}>
                        <Card title="chap-blocks">
                            <p>The gallery of Chap's building blocks for apps is deployed with every change, so anyone can try them.</p>
                        </Card>
                        <Card title="chap-devops">
                            <p>A benchmark that measures how a Chap server copes with larger datasets, more API workers and a second user. An internal tool, not for production.</p>
                        </Card>
                        <Card title="Learning material">
                            <p>The first webinar, on models, baseline models and metrics, with slides and a practice set to try afterwards.</p>
                        </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Get the release',
            part: 2,
            content: () => (
                <>
                    <Heading title="Get the release" lede="Update the Modeling app from the DHIS2 App Hub, and chap-core on your Chap server." />
                    <Cards columns={2}>
                        <Card title="Modeling app 7.6">
                            <p><a href="https://github.com/dhis2-chap/chap-frontend/releases">Release notes on GitHub</a></p>
                        </Card>
                        <Card title="chap-core 2.8">
                            <p><a href="https://github.com/dhis2-chap/chap-core/releases">Release notes on GitHub</a></p>
                        </Card>
                    </Cards>
                    <Note>Questions and feedback are welcome on the <a href="https://community.dhis2.org/">DHIS2 Community of Practice</a>.</Note>
                </>
            ),
        },
    ],
};
