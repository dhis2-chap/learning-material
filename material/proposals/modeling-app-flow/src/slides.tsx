import { Discussion, Heading, Points, Reveal, TitleSlide, type Presentation } from '@learning-material/deck';
import { FlowLegend, ProposedFlow, TodayFlow } from './FlowDiagrams';

const TITLE = 'A simpler flow for the Modeling App';
const LABEL = 'Proposal';
const PARTS = ['Today and proposed', 'What would change, and what we ask you'];

const CHANGES = [
    <>
        <strong>Two jobs instead of one long chain.</strong> One person says what to predict, with which data, and which modeling
        packages to try. Another looks at the ranked results and promotes a model to predictions. They can be the same person.
    </>,
    <>
        <strong>Chap does the wiring.</strong> It configures every package with the chosen covariates, builds the dataset, tunes (HPO or
        the defaults), backtests, and notifies when results are ready. Configuring a model by hand is rarely a good use of a person’s time.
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
    <>
        <strong>What if a package cannot use a covariate?</strong> Run it without, or leave it out and say why?
    </>,
    <>
        <strong>Does this help modelers who would rather use the command line?</strong> Or does that need its own path?
    </>,
];

/** Three slides for the Thursday meeting on 12 November 2026: a title, the two flows, and the points to discuss. */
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
                    eyebrow="Ideas for feedback · November 2026"
                    title={TITLE}
                    lede="The Modeling App has grown a lot of functionality and has become hard to use and understand. These are the team’s thoughts on how to address that. Nothing is decided: we want your feedback."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'Today and proposed',
            part: 0,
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
            title: 'What would change, and what we ask you',
            part: 1,
            steps: CHANGES.length - 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker="Ideas, not decisions" title="What would change, and what we ask you" />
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
    ],
};
