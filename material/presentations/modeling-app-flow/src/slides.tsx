import { Fragment } from 'react';
import { Callout, Card, Cards, Discussion, Heading, Note, Points, Reveal, TitleSlide, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { ChapEvaluationPlot } from '@learning-material/teaching';
import { FlowLegend, ProposedFlow, TodayFlow } from './FlowDiagrams';
import mockupSetupTop from './mockups/mockup-1a-setup.png';
import mockupSetupBottom from './mockups/mockup-1b-setup.png';
import mockupJob from './mockups/mockup-2-job.png';
import mockupReview from './mockups/mockup-3-review.png';

const TITLE = 'The Modeling App: recent feedback and some ideas';
const LABEL = 'Proposal';
const PARTS = ['Recent feedback on the Modeling App', 'A simpler flow in the Modeling App', 'Building blocks, user stories and the CLI'];

const USER_STORIES = 'https://github.com/dhis2-chap/user-stories';
const BLOCKS_GALLERY = 'https://blocks.edvinas.no';

const HEARD = [
    <>
        <strong>The Modeling App has become quite advanced.</strong> It has a lot of functionality now, and it is difficult to use and
        understand.
    </>,
    <>
        <strong>Some modelers would often want to use the Chap command line.</strong> And it is unclear how to do that efficiently and correctly today.
    </>,
    <>
        <strong>The terms are confusing.</strong> Model template, configured model and trained model are often misunderstood or mixed
        up.
    </>,
    <>
        <strong>Covered in the webinar series.</strong> Model template is now called modeling package. A modeling package becomes a
        configured model when its choices are made, and a trained model when it has learned from data. The app’s screens still say
        model template.
    </>,
];

const CHANGES = [
    <>
        <strong>Two jobs instead of one long chain.</strong> One person says what to predict, with which data, and which modeling
        packages to try. Another looks at the ranked results and promotes a model to predictions. They can be the same person.
    </>,
    <>
        <strong>Chap does the wiring, with CAPS and the Open Climate Service supplying the data.</strong> It configures every package with the chosen covariates, builds the dataset, tunes (HPO or
        the defaults), backtests, and notifies when results are ready.
    </>,
    <>
        <strong>Data comes through the Open Climate Service and CAPS.</strong> The setup screen lists what the services on the instance
        can provide and imports what is missing, so nobody links data elements and covariate names by hand.
    </>,
    <>
        <strong>The current pages stay for those who want control.</strong> Models, Datasets and Evaluations move under “Advanced”, where
        you can still pick covariates per package or configure a model yourself.
    </>,
    <>
        <strong>A new word.</strong> We suggest <strong>modeling package</strong> for what the app now calls a model template: code that is
        configured into a <strong>configured model</strong>, which is trained into a <strong>trained model</strong>. Tell us if it reads
        wrong.
    </>,
];

const QUESTIONS = [
    <>
        <strong>Who are the two users?</strong> An HMIS or data officer for setup, and a surveillance lead or epidemiologist for review?
    </>,
    <>
        <strong>Are there more roles?</strong> Someone who adds modeling packages, or someone who watches running predictions and alerts?
    </>,
    <>
        <strong>How should this talk to the Open Climate Service and CAPS?</strong> And who creates the data element when a source is not
        imported yet?
    </>,
    <>
        <strong>What should tuning cost by default?</strong> Tuning every package can take hours on a small server.
    </>,
];

/** The CLI proposal: tune on the train part of a split the app defined, then evaluate without overlap. */
const CLI_STEPS: { where: 'Modeling App' | 'CLI'; title: string; text: string }[] = [
    { where: 'Modeling App', title: '1 Define the split', text: 'Pick a dataset and backtest parameters. Chap stores them as a specification.' },
    { where: 'Modeling App', title: '2 Export the train part', text: 'Download the data up to the split point, with a small file that says which split it is.' },
    { where: 'CLI', title: '3 Tune', text: 'Run chap eval in HPO mode on the exported data. The CLI checks that the data is unchanged.' },
    { where: 'CLI', title: '4 Write the tuned config', text: 'The file holds the chosen option values and the split it was tuned on.' },
    { where: 'Modeling App', title: '5 Upload the config', text: 'The app creates a configured model and keeps the record of what it was tuned on.' },
    { where: 'Modeling App', title: '6 Evaluate', text: 'Under the same split: clean. Any other split is checked for overlap with the tuning data.' },
];

const CLI_DECISIONS = [
    <>
        <strong>Metadata format.</strong> A separate small file next to the CSV, or header lines in it? Header lines would break pandas, R
        and Excel.
    </>,
    <>
        <strong>On overlap.</strong> Warn and record it on the backtest, or refuse to run?
    </>,
    <>
        <strong>Split parameters.</strong> Tuning fixes them up front: tune on 12 splits, and the clean evaluation is also 12 splits.
    </>,
    <>
        <strong>Hand-picked configs.</strong> Should the CLI print the “tuned on” record for a run from MLflow, so a config made by hand can
        carry it too?
    </>,
];

/** Knut's three mockups of the proposed screens, from the meeting artifact; names and numbers in them are made up. */
const MOCKUPS = [
    {
        src: mockupSetupTop,
        title: 'Set up a forecast: what, and with which data',
        text: 'The first screen the data setup person sees. Each covariate has a source picker listing what the Open Climate Service or CAPS on the same instance can provide, and whether it is already in DHIS2 or will be imported.',
    },
    {
        src: mockupSetupBottom,
        title: 'Set up a forecast: which packages, and how hard to try',
        text: 'Further down the same screen: the modeling packages to try, with the naive baseline always included, and one choice between tuning every package automatically or using the defaults. Then Start, and leave the page.',
    },
    {
        src: mockupJob,
        title: 'The long job, and the notification',
        text: 'What both people see while Chap works. Each step that used to be a page is now a line in a progress list. When it is done, the reviewer gets a message in their DHIS2 inbox.',
    },
    {
        src: mockupReview,
        title: 'Review and promote',
        text: 'The reviewer’s screen. Models are ranked against baselines, with a forecast plot for the selected one. Promoting turns the chosen model into a prediction that runs every month. No dataset, package or covariate settings appear here.',
    },
];

const Mockup = ({ step }: { step: number }) => {
    const mockup = MOCKUPS[Math.min(step, MOCKUPS.length - 1)];
    return (
        <div className="mockup">
            <div className="mockup-text">
                <p className="eyebrow">Mockup {step + 1} of {MOCKUPS.length}</p>
                <h3>{mockup.title}</h3>
                <p>{mockup.text}</p>
                <p className="muted">Screens, names and numbers are illustrative.</p>
            </div>
            <img src={mockup.src} alt={`Mockup: ${mockup.title}`} />
        </div>
    );
};

const CliFlow = () => (
    <div className="cli-flow">
        {[CLI_STEPS.slice(0, 3), CLI_STEPS.slice(3)].map((row, rowIndex) => (
            <div className="flow" key={rowIndex}>
                {row.map((step, index) => (
                    <Fragment key={step.title}>
                        {index > 0 && (
                            <span className="flow-arrow" aria-hidden="true">
                                →
                            </span>
                        )}
                        <div className={step.where === 'CLI' ? 'flow-step flow-step-rule' : 'flow-step'}>
                            <p className="eyebrow">{step.where}</p>
                            <p>
                                <strong>{step.title}</strong>
                            </p>
                            <p>{step.text}</p>
                        </div>
                    </Fragment>
                ))}
            </div>
        ))}
    </div>
);

/**
 * For the Thursday meeting on 12 November 2026: about 15 minutes of slides and 5 minutes of discussion, following the
 * plan in the team's work session notes. Everything is presented as ideas to get feedback on.
 */
export const presentation: Presentation = {
    slug: 'modeling-app-flow',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow="Ideas for feedback · 12 November 2026"
                    title={TITLE}
                />
            ),
        },

        // Part 1: what we heard --------------------------------------------------------------------------------------
        {
            title: 'Recent feedback on the Modeling App',
            part: 0,
            steps: HEARD.length - 1,
            content: ({ step }) => (
                <>
                    <Heading kicker="What we heard" title="Recent feedback on the Modeling App" lede="Our understanding of the feedback so far (correct us if we got it wrong)." />
                    <Points items={HEARD} step={step} />
                </>
            ),
        },
        {
            title: 'How we want to address it',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Four threads" title="How we want to address it" lede="We have some suggestions based on internal discussions. We would like your feedback, and to develop the changes together with you." />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            <Card title="A simpler user flow in the Modeling App">
                                <p>Organise the app around what people need to do, not around the database tables. Details on the next slides.</p>
                            </Card>
                            <Card title="Building blocks for the Modeling App and other apps">
                                <p>A repository of components that can be used to tailor apps and user interfaces to different use cases.</p>
                            </Card>
                            <Card title="Refined user stories">
                                <p>A list of who uses Chap and what they need to do. Anyone can suggest a new story.</p>
                            </Card>
                            <Card title="Changes to working with the command line">
                                <p>A clear path for modelers who tune and evaluate in the CLI, without losing the link to what the app shows.</p>
                            </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },

        // Part 2: the flow -------------------------------------------------------------------------------------------
        {
            title: 'Today and proposed',
            part: 1,
            steps: 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker="Modeling App user flow" title="Two jobs instead of one long chain" />
                    <div className="flow-compare">
                        <Reveal step={step}>
                            <div className="flow-block">
                                <div>
                                    <h3>Today</h3>
                                    <p>The app follows the database tables: models, datasets, evaluations, predictions. Adding rainfall as a covariate takes six pages in two apps, with the links kept in one person’s head.</p>
                                </div>
                                <TodayFlow />
                            </div>
                            <div className="flow-block">
                                <div>
                                    <h3>Proposed</h3>
                                    <p>One setup screen, automatic configuration and evaluation, one review screen.</p>
                                    <FlowLegend />
                                </div>
                                <ProposedFlow />
                            </div>
                        </Reveal>
                    </div>
                </div>
            ),
        },
        {
            title: 'Mockups of a possible flow',
            part: 1,
            steps: MOCKUPS.length - 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker="MOCKUPS, NOT DESIGNS" title="Mockups of a possible flow" />
                    <Mockup step={step} />
                </div>
            ),
        },
        {
            title: 'Overview of changes and questions to you',
            part: 1,
            steps: CHANGES.length - 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker="Ideas, not decisions" title="Overview of changes and questions to you" />
                    <div className="split">
                        <div className="split-main">
                            <Points items={CHANGES} step={step} />
                        </div>
                        <div>
                            <p className="eyebrow">To discuss</p>
                            <Discussion items={QUESTIONS} />
                        </div>
                    </div>
                </div>
            ),
        },

        // Part 3: blocks, user stories, CLI ---------------------------------------------------------------------------
        {
            title: 'Building blocks',
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker="Work in progress"
                        title="Building blocks for the Modeling App and other apps"
                        lede="A set of reusable blocks for Chap: charts, maps, tables, period controls, data hooks and whole modeling screens, each usable on its own."
                    />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>Tailor an app to a use case.</strong> Pick the blocks a country or a team needs and leave out the rest, instead of
                                one app that has to do everything.
                            </>,
                            <>
                                <strong>Cooperate with the community on apps.</strong> Others can build their own screens and tools on the same blocks, and
                                improvements to a block reach every app that uses it.
                            </>,
                            <>
                                <strong>Use one chart or a whole workflow.</strong> Nothing requires DHIS2 or an app shell, so the same blocks work in the
                                Modeling App, in a dashboard, or in material like these slides.
                            </>,
                        ]}
                    />
                    <Callout>
                        <p>
                            Browse the blocks in the gallery: <a href={BLOCKS_GALLERY}>{BLOCKS_GALLERY.replace('https://', '')}</a>. This is an early
                            draft of how it could be set up, and we would like to hear what you think.
                        </p>
                    </Callout>
                </>
            ),
        },
        {
            title: 'Example: an evaluation plot',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Building blocks"
                        title="Example: an evaluation plot"
                        lede="The evaluation plot from the blocks, here with example data: a simple baseline model tested on a made-up district."
                    />
                    <ChapEvaluationPlot data={SYNTHETIC_DISTRICT} legend={false} />
                </>
            ),
        },
        {
            title: 'User stories',
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker="Anyone can contribute"
                        title="User stories: who uses Chap, and what they need to do"
                        lede="The stories now live in their own repository, one file per domain, so a story can span several products and be edited without a release. Tools read them too: the documentation review walks each story through the docs as that reader."
                    />
                    <Cards columns={2}>
                        <Card title="Start an evaluation (planned)">
                            <p>
                                <em>An analyst at the Ministry of Health:</em> choose the disease to predict, the covariates available in my instance and
                                the candidate models, and start an evaluation of them.
                            </p>
                        </Card>
                        <Card title="Judge evaluations (planned)">
                            <p>
                                <em>An analyst or modeler at the Ministry of Health:</em> see whether any evaluated model is good enough for my decision, and
                                promote it to a prediction setup. May be a different person.
                            </p>
                        </Card>
                    </Cards>
                    <Callout>
                        <p>
                            These two are the two jobs in the proposed flow. The stories are early drafts: anyone is welcome to look through them and
                            suggest new stories or changes at <a href={USER_STORIES}>github.com/dhis2-chap/user-stories</a>.
                        </p>
                    </Callout>
                </>
            ),
        },
        {
            title: 'Working with the CLI',
            part: 2,
            content: () => (
                <div className="proposal-compact">
                    <Heading
                        kicker="A chap-core design sketch"
                        title="Working with the CLI: tune on a train split, evaluate without overlap"
                        lede="A modeler tunes in the CLI on exactly the training part of a split the app defined, and the app knows it when the tuned model is evaluated."
                    />
                    <CliFlow />
                </div>
            ),
        },
        {
            title: 'CLI: decisions before building',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="A chap-core design sketch" title="Decisions before building the CLI path" />
                    <Discussion items={CLI_DECISIONS} />
                </>
            ),
        },

        // Close -------------------------------------------------------------------------------------------------------
        {
            title: 'Discuss',
            content: () => (
                <>
                    <Heading kicker="Five minutes" title="What we would like from you" />
                    <Discussion
                        items={[
                            <>Does the two-job flow fit how work is done where you are? Who would the two people be?</>,
                            <>The user stories are early drafts. Anyone is welcome to look through them and suggest new stories or changes.</>,
                            <>Would you build your own app or screen on the blocks, and what would it need?</>,
                            <>Does the CLI path serve the modelers you know?</>,
                        ]}
                    />
                    <Note>
                        User stories: <a href={USER_STORIES}>github.com/dhis2-chap/user-stories</a>. Learning material, including these slides: the site you are looking at.
                    </Note>
                </>
            ),
        },
    ],
};
