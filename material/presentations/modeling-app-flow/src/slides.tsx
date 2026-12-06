import { Fragment } from 'react';
import { Callout, Card, Cards, Discussion, Heading, i18n, N_, Note, Points, Reveal, rich, TitleSlide, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { ChapEvaluationPlot } from '@learning-material/teaching';
import { FlowLegend, ProposedFlow, TodayFlow } from './FlowDiagrams';
import mockupSetupTop from './mockups/mockup-1a-setup.png';
import mockupSetupBottom from './mockups/mockup-1b-setup.png';
import mockupJob from './mockups/mockup-2-job.png';
import mockupReview from './mockups/mockup-3-review.png';

const TITLE = N_('The Modeling App: recent feedback and some ideas');
const LABEL = N_('Proposal');
const PARTS = [N_('Recent feedback on the Modeling App'), N_('A simpler flow in the Modeling App'), N_('Building blocks, user stories and the CLI')];

const USER_STORIES = 'https://github.com/dhis2-chap/user-stories';
const BLOCKS_GALLERY = 'https://blocks.edvinas.no';

/** Points with bold words in them, each one text; shown with `richItems`. */
const richItems = (items: string[]) => items.map(item => rich(i18n.t(item)));

const HEARD = [
    N_('<strong>The Modeling App has become quite advanced.</strong> It has a lot of functionality now, and it is difficult to use and understand.'),
    N_('<strong>Some modelers would often want to use the Chap command line.</strong> And it is unclear how to do that efficiently and correctly today.'),
    N_('<strong>The terms are confusing.</strong> Model template, configured model and trained model are often misunderstood or mixed up.'),
    N_(
        '<strong>Covered in the webinar series.</strong> Model template is now called modeling package. A modeling package becomes a configured model when its choices are made, and a trained model when it has learned from data. The app’s screens still say model template.',
    ),
];

const CHANGES = [
    N_(
        '<strong>Two jobs instead of one long chain.</strong> One person says what to predict, with which data, and which modeling packages to try. Another looks at the ranked results and promotes a model to predictions. They can be the same person.',
    ),
    N_(
        '<strong>Chap does the wiring, with CAPS and the Open Climate Service supplying the data.</strong> It configures every package with the chosen covariates, builds the dataset, tunes (HPO or the defaults), backtests, and notifies when results are ready.',
    ),
    N_(
        '<strong>Data comes through the Open Climate Service and CAPS.</strong> The setup screen lists what the services on the instance can provide and imports what is missing, so nobody links data elements and covariate names by hand.',
    ),
    N_(
        '<strong>The current pages stay for those who want control.</strong> Models, Datasets and Evaluations move under “Advanced”, where you can still pick covariates per package or configure a model yourself.',
    ),
    N_(
        '<strong>A new word.</strong> We suggest <strong>modeling package</strong> for what the app now calls a model template: code that is configured into a <strong>configured model</strong>, which is trained into a <strong>trained model</strong>. Tell us if it reads wrong.',
    ),
];

const QUESTIONS = [
    N_('<strong>Who are the two users?</strong> An HMIS or data officer for setup, and a surveillance lead or epidemiologist for review?'),
    N_('<strong>Are there more roles?</strong> Someone who adds modeling packages, or someone who watches running predictions and alerts?'),
    N_('<strong>How should this talk to the Open Climate Service and CAPS?</strong> And who creates the data element when a source is not imported yet?'),
    N_('<strong>What should tuning cost by default?</strong> Tuning every package can take hours on a small server.'),
];

/** The CLI proposal: tune on the train part of a split the app defined, then evaluate without overlap. */
const CLI_STEPS: { where: 'Modeling App' | 'CLI'; title: string; text: string }[] = [
    { where: 'Modeling App', title: N_('1 Define the split'), text: N_('Pick a dataset and backtest parameters. Chap stores them as a specification.') },
    { where: 'Modeling App', title: N_('2 Export the train part'), text: N_('Download the data up to the split point, with a small file that says which split it is.') },
    { where: 'CLI', title: N_('3 Tune'), text: N_('Run chap eval in HPO mode on the exported data. The CLI checks that the data is unchanged.') },
    { where: 'CLI', title: N_('4 Write the tuned config'), text: N_('The file holds the chosen option values and the split it was tuned on.') },
    { where: 'Modeling App', title: N_('5 Upload the config'), text: N_('The app creates a configured model and keeps the record of what it was tuned on.') },
    { where: 'Modeling App', title: N_('6 Evaluate'), text: N_('Under the same split: clean. Any other split is checked for overlap with the tuning data.') },
];

const CLI_DECISIONS = [
    N_('<strong>Metadata format.</strong> A separate small file next to the CSV, or header lines in it? Header lines would break pandas, R and Excel.'),
    N_('<strong>On overlap.</strong> Warn and record it on the backtest, or refuse to run?'),
    N_('<strong>Split parameters.</strong> Tuning fixes them up front: tune on 12 splits, and the clean evaluation is also 12 splits.'),
    N_(
        '<strong>Hand-picked configs.</strong> Should the CLI print the “tuned on” record for a run from MLflow, so a config made by hand can carry it too?',
    ),
];

/** Knut's three mockups of the proposed screens, from the meeting artifact; names and numbers in them are made up. */
const MOCKUPS = [
    {
        src: mockupSetupTop,
        title: N_('Set up a forecast: what, and with which data'),
        text: N_(
            'The first screen the data setup person sees. Each covariate has a source picker listing what the Open Climate Service or CAPS on the same instance can provide, and whether it is already in DHIS2 or will be imported.',
        ),
    },
    {
        src: mockupSetupBottom,
        title: N_('Set up a forecast: which packages, and how hard to try'),
        text: N_(
            'Further down the same screen: the modeling packages to try, with the naive baseline always included, and one choice between tuning every package automatically or using the defaults. Then Start, and leave the page.',
        ),
    },
    {
        src: mockupJob,
        title: N_('The long job, and the notification'),
        text: N_(
            'What both people see while Chap works. Each step that used to be a page is now a line in a progress list. When it is done, the reviewer gets a message in their DHIS2 inbox.',
        ),
    },
    {
        src: mockupReview,
        title: N_('Review and promote'),
        text: N_(
            'The reviewer’s screen. Models are ranked against baselines, with a forecast plot for the selected one. Promoting turns the chosen model into a prediction that runs every month. No dataset, package or covariate settings appear here.',
        ),
    },
];

const Mockup = ({ step }: { step: number }) => {
    const mockup = MOCKUPS[Math.min(step, MOCKUPS.length - 1)];
    return (
        <div className="mockup">
            <div className="mockup-text">
                <p className="eyebrow">{i18n.t('Mockup {{number}} of {{total}}', { number: step + 1, total: MOCKUPS.length })}</p>
                <h3>{i18n.t(mockup.title)}</h3>
                <p>{i18n.t(mockup.text)}</p>
                <p className="muted">{i18n.t('Screens, names and numbers are illustrative.')}</p>
            </div>
            <img src={mockup.src} alt={i18n.t('Mockup: {{title}}', { title: i18n.t(mockup.title) })} />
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
                                <strong>{i18n.t(step.title)}</strong>
                            </p>
                            <p>{i18n.t(step.text)}</p>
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
                    eyebrow={i18n.t('Ideas for feedback · 12 November 2026')}
                    title={i18n.t(TITLE)}
                />
            ),
        },

        // Part 1: what we heard --------------------------------------------------------------------------------------
        {
            title: N_('Recent feedback on the Modeling App'),
            part: 0,
            steps: HEARD.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('What we heard')}
                        title={i18n.t('Recent feedback on the Modeling App')}
                        lede={i18n.t('Our understanding of the feedback so far (correct us if we got it wrong).')}
                    />
                    <Points items={richItems(HEARD)} step={step} />
                </>
            ),
        },
        {
            title: N_('How we want to address it'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('Four threads')}
                        title={i18n.t('How we want to address it')}
                        lede={i18n.t('We have some suggestions based on internal discussions. We would like your feedback, and to develop the changes together with you.')}
                    />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            <Card title={i18n.t('A simpler user flow in the Modeling App')}>
                                <p>{i18n.t('Organise the app around what people need to do, not around the database tables. Details on the next slides.')}</p>
                            </Card>
                            <Card title={i18n.t('Building blocks for the Modeling App and other apps')}>
                                <p>{i18n.t('A repository of components that can be used to tailor apps and user interfaces to different use cases.')}</p>
                            </Card>
                            <Card title={i18n.t('Refined user stories')}>
                                <p>{i18n.t('A list of who uses Chap and what they need to do. Anyone can suggest a new story.')}</p>
                            </Card>
                            <Card title={i18n.t('Changes to working with the command line')}>
                                <p>{i18n.t('A clear path for modelers who tune and evaluate in the CLI, without losing the link to what the app shows.')}</p>
                            </Card>
                        </Reveal>
                    </Cards>
                </>
            ),
        },

        // Part 2: the flow -------------------------------------------------------------------------------------------
        {
            title: N_('Today and proposed'),
            part: 1,
            steps: 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker={i18n.t('Modeling App user flow')} title={i18n.t('Two jobs instead of one long chain')} />
                    <div className="flow-compare">
                        <Reveal step={step}>
                            <div className="flow-block">
                                <div>
                                    <h3>{i18n.t('Today')}</h3>
                                    <p>
                                        {i18n.t(
                                            'The app follows the database tables: models, datasets, evaluations, predictions. Adding rainfall as a covariate takes six pages in two apps, with the links kept in one person’s head.',
                                        )}
                                    </p>
                                </div>
                                <TodayFlow />
                            </div>
                            <div className="flow-block">
                                <div>
                                    <h3>{i18n.t('Proposed')}</h3>
                                    <p>{i18n.t('One setup screen, automatic configuration and evaluation, one review screen.')}</p>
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
            title: N_('Mockups of a possible flow'),
            part: 1,
            steps: MOCKUPS.length - 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker={i18n.t('MOCKUPS, NOT DESIGNS')} title={i18n.t('Mockups of a possible flow')} />
                    <Mockup step={step} />
                </div>
            ),
        },
        {
            title: N_('Overview of changes and questions to you'),
            part: 1,
            steps: CHANGES.length - 1,
            content: ({ step }) => (
                <div className="proposal-compact">
                    <Heading kicker={i18n.t('Ideas, not decisions')} title={i18n.t('Overview of changes and questions to you')} />
                    <div className="split">
                        <div className="split-main">
                            <Points items={richItems(CHANGES)} step={step} />
                        </div>
                        <div>
                            <p className="eyebrow">{i18n.t('To discuss')}</p>
                            <Discussion items={richItems(QUESTIONS)} />
                        </div>
                    </div>
                </div>
            ),
        },

        // Part 3: blocks, user stories, CLI ---------------------------------------------------------------------------
        {
            title: N_('Building blocks'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('Work in progress')}
                        title={i18n.t('Building blocks for the Modeling App and other apps')}
                        lede={i18n.t('A set of reusable blocks for Chap: charts, maps, tables, period controls, data hooks and whole modeling screens, each usable on its own.')}
                    />
                    <Points
                        step={step}
                        items={[
                            rich(
                                i18n.t(
                                    '<strong>Tailor an app to a use case.</strong> Pick the blocks a country or a team needs and leave out the rest, instead of one app that has to do everything.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Cooperate with the community on apps.</strong> Others can build their own screens and tools on the same blocks, and improvements to a block reach every app that uses it.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Use one chart or a whole workflow.</strong> Nothing requires DHIS2 or an app shell, so the same blocks work in the Modeling App, in a dashboard, or in material like these slides.',
                                ),
                            ),
                        ]}
                    />
                    <Callout>
                        <p>
                            {rich(
                                i18n.t(
                                    'Browse the blocks in the gallery: <link/>. This is an early draft of how it could be set up, and we would like to hear what you think.',
                                ),
                                { link: <a href={BLOCKS_GALLERY}>{BLOCKS_GALLERY.replace('https://', '')}</a> },
                            )}
                        </p>
                    </Callout>
                </>
            ),
        },
        {
            title: N_('Example: an evaluation plot'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Building blocks')}
                        title={i18n.t('Example: an evaluation plot')}
                        lede={i18n.t('The evaluation plot from the blocks, here with example data: a simple baseline model tested on a made-up district.')}
                    />
                    <ChapEvaluationPlot data={SYNTHETIC_DISTRICT} legend={false} />
                </>
            ),
        },
        {
            title: N_('User stories'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Anyone can contribute')}
                        title={i18n.t('User stories: who uses Chap, and what they need to do')}
                        lede={i18n.t(
                            'The stories now live in their own repository, one file per domain, so a story can span several products and be edited without a release. Tools read them too: the documentation review walks each story through the docs as that reader.',
                        )}
                    />
                    <Cards columns={2}>
                        <Card title={i18n.t('Start an evaluation (planned)')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        '<em>An analyst at the Ministry of Health:</em> choose the disease to predict, the covariates available in my instance and the candidate models, and start an evaluation of them.',
                                    ),
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Judge evaluations (planned)')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        '<em>An analyst or modeler at the Ministry of Health:</em> see whether any evaluated model is good enough for my decision, and promote it to a prediction setup. May be a different person.',
                                    ),
                                )}
                            </p>
                        </Card>
                    </Cards>
                    <Callout>
                        <p>
                            {rich(
                                i18n.t(
                                    'These two are the two jobs in the proposed flow. The stories are early drafts: anyone is welcome to look through them and suggest new stories or changes at <link/>.',
                                ),
                                { link: <a href={USER_STORIES}>{'github.com/dhis2-chap/user-stories'}</a> },
                            )}
                        </p>
                    </Callout>
                </>
            ),
        },
        {
            title: N_('Working with the CLI'),
            part: 2,
            content: () => (
                <div className="proposal-compact">
                    <Heading
                        kicker={i18n.t('A chap-core design sketch')}
                        title={i18n.t('Working with the CLI: tune on a train split, evaluate without overlap')}
                        lede={i18n.t('A modeler tunes in the CLI on exactly the training part of a split the app defined, and the app knows it when the tuned model is evaluated.')}
                    />
                    <CliFlow />
                </div>
            ),
        },
        {
            title: N_('CLI: decisions before building'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('A chap-core design sketch')} title={i18n.t('Decisions before building the CLI path')} />
                    <Discussion items={richItems(CLI_DECISIONS)} />
                </>
            ),
        },

        // Close -------------------------------------------------------------------------------------------------------
        {
            title: N_('Discuss'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Five minutes')} title={i18n.t('What we would like from you')} />
                    <Discussion
                        items={[
                            <>{i18n.t('Does the two-job flow fit how work is done where you are? Who would the two people be?')}</>,
                            <>{i18n.t('The user stories are early drafts. Anyone is welcome to look through them and suggest new stories or changes.')}</>,
                            <>{i18n.t('Would you build your own app or screen on the blocks, and what would it need?')}</>,
                            <>{i18n.t('Does the CLI path serve the modelers you know?')}</>,
                        ]}
                    />
                    <Note>
                        {rich(i18n.t('User stories: <link/>. Learning material, including these slides: the site you are looking at.'), {
                            link: <a href={USER_STORIES}>{'github.com/dhis2-chap/user-stories'}</a>,
                        })}
                    </Note>
                </>
            ),
        },
    ],
};
