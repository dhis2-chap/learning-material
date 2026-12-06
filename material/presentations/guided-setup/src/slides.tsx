import { Card, Cards, Feature, Heading, i18n, LiveJoin, LiveJoinedCount, LivePoll, N_, Note, Points, Reveal, rich, SectionSlide, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as modelingAppFlow } from '@learning-material/modeling-app-flow/slides';
import { FEEDBACK_QUESTIONS } from './questions';

// A walk through the guided setup, a prototype on the chap-frontend branch eas/feat/clim-1752-modeling-workflow
// (CLIM-1752), step by step, for feedback. Each step has a screen recording from src/videos/ (how they were made:
// RECORDING.md); a slide shows "Recording to come" until its clip is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = N_('A guided setup in the Modeling App');
const LABEL = N_('Proposal');
const PARTS = [N_('Background'), N_('The four steps'), N_('Your feedback')];

const STEPS = [
    { name: N_('Data'), text: N_('Choose data you imported, or import it from DHIS2.') },
    { name: N_('Evaluate'), text: N_('Try models on past data, next to simple baseline models.') },
    { name: N_('Promote'), text: N_('Choose the model that makes your predictions.') },
    { name: N_('Predict'), text: N_('Run predictions, review their signals, and keep checking the model.') },
];

// The two user stories that cover steps 1 to 3, quoted from github.com/dhis2-chap/user-stories (modeling-app.yaml, read
// 25 November 2026). Both are planned: where the team wants to get to.
const USER_STORIES = 'https://github.com/dhis2-chap/user-stories';
/** The guide on this site that lists the stories and has a form to propose one. */
const USER_STORIES_PAGE = '../../guides/user-stories/';
const STORIES = [
    {
        title: N_('Start an evaluation'),
        reader: N_('An analyst at the ministry of health or elsewhere'),
        goal: N_('Choose the disease to predict, the covariates available in my instance and the candidate models, and start an evaluation of them.'),
        steps: N_('Steps 1 and 2: Data, Evaluate'),
    },
    {
        title: N_('Judge the evaluations'),
        reader: N_('An analyst or modeller at the ministry of health'),
        goal: N_('See whether any evaluated model is good enough for my decision, and promote it to a prediction setup.'),
        steps: N_('Steps 2 and 3: Evaluate, Promote'),
    },
];

/** What each story says it needs ("done when"), next to what the prototype does. */
const DONE_WHEN = [
    { story: N_('Start an evaluation'), asks: N_('An evaluation is running for every candidate model on my data.'), prototype: N_('Yes: every model you picked is evaluated, and the baselines too.') },
    { story: N_('Start an evaluation'), asks: N_('It is clear in the app when it is done, maybe with an email as an option.'), prototype: N_('Partly: the Evaluate page counts the models still running. No email or other notification yet.') },
    { story: N_('Judge the evaluations'), asks: N_('Every model is shown against the baselines, and the docs say what the comparison means.'), prototype: N_('Partly: against one baseline at a time, which you can switch. The user guides do not explain the comparison yet.') },
    { story: N_('Judge the evaluations'), asks: N_('I can tell which model, if any, to promote, and have done so.'), prototype: N_('Partly: two checks and a chart, the same for every decision. They do not stop you promoting a model that fails them.') },
];

/** The four steps in a row, shown one at a time. */
const FourSteps = ({ step }: { step: number }) => (
    <div className="flow flow-4">
        {STEPS.flatMap((item, index) => {
            const hidden = index > step;
            const box = (
                <div key={item.name} className={hidden ? 'flow-step reveal-hidden' : 'flow-step'} aria-hidden={hidden || undefined}>
                    <p><strong>{index + 1} {i18n.t(item.name)}</strong></p>
                    <p>{i18n.t(item.text)}</p>
                </div>
            );
            if (index === 0) return [box];
            const arrow = <span key={`${item.name}-arrow`} className={hidden ? 'flow-arrow reveal-hidden' : 'flow-arrow'} aria-hidden="true">→</span>;
            return [arrow, box];
        })}
    </div>
);

/** One slide of the walk-through: a recording of the step, and what to notice in it. */
const stepSlide = ({ title, kicker, lede, video, caption, points }: {
    title: string;
    kicker: string;
    lede: string;
    video: string;
    caption: string;
    points: string[];
}) => ({
    title,
    part: 1,
    steps: points.length - 1,
    content: ({ step }: { step: number }) => (
        <>
            <Heading kicker={i18n.t(kicker)} title={i18n.t(title)} lede={i18n.t(lede)} />
            <Feature step={step} src={clip(video)} caption={i18n.t(caption)} points={points.map(point => i18n.t(point))} />
        </>
    ),
});

export const presentation: Presentation = {
    slug: 'guided-setup',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    live: FEEDBACK_QUESTIONS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide
                    eyebrow={i18n.t('DHIS2 Modeling App · Proposal for feedback · 26 November 2026')}
                    title={i18n.t(TITLE)}
                    lede={i18n.t('The ideas come from internal discussions of recent feedback. This is a working prototype, not a release. We would like your feedback, and to develop it together with you.')}
                    parts={PARTS.map(part => i18n.t(part))}
                />
            ),
        },
        {
            title: N_('Answer from your phone'),
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading
                            kicker={i18n.t('Before we start')}
                            title={i18n.t('Answer from your phone')}
                            lede={i18n.t('Scan the code now and keep the page open. At the end you answer two short questions about the flow.')}
                        />
                        <Note>{i18n.t('Anonymous: no name is saved. On a laptop, open the link we paste in the chat.')}</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },
        ...takeSlides(modelingAppFlow, ['Recent feedback on the Modeling App'], 0),
        {
            title: N_('Four steps from DHIS2 data to predictions'),
            part: 0,
            steps: STEPS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Four steps from DHIS2 data to predictions')}
                        lede={i18n.t('Today you find your way through datasets, evaluations, models and prediction setups yourself, in the right order. The guided setup takes you through them in order. The detailed pages stay, under All tools.')}
                    />
                    <FourSteps step={step} />
                </>
            ),
        },
        {
            title: N_('The user stories behind the flow'),
            part: 0,
            steps: STORIES.length,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('User stories')}
                        title={i18n.t('The user stories behind the flow')}
                        lede={i18n.t('A user story says who needs to do what, and when it is done. Two of the team’s stories cover steps 1 to 3; different people may do them.')}
                    />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            {STORIES.map(story => (
                                <Card key={story.title} title={i18n.t(story.title)}>
                                    <p className="muted">{i18n.t(story.reader)}</p>
                                    <p>“{i18n.t(story.goal)}”</p>
                                    <p><strong>{i18n.t(story.steps)}</strong></p>
                                </Card>
                            ))}
                        </Reveal>
                    </Cards>
                    {step >= STORIES.length && (
                        <Note>
                            {rich(
                                i18n.t('Both stories are marked planned: where we want to get to, not what works today. Please contribute your user stories on the <page>user stories page</page>, where you can see them all and propose one, or in <github/>.'),
                                { page: <a href={USER_STORIES_PAGE} />, github: <a href={USER_STORIES}>{'github.com/dhis2-chap/user-stories'}</a> },
                            )}
                        </Note>
                    )}
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} question={i18n.t('One example, from DHIS2 data to reviewed signals.')} />,
        },
        stepSlide({
            title: N_('Your setups'),
            kicker: N_('Start page'),
            lede: N_('The app opens on your setups: each set of imported data is one. The example we follow is already at the last step here.'),
            video: 'overview',
            caption: N_('The start page of the guided setup, with demo data'),
            points: [
                N_('A tag shows how far each setup has come, for example ready to promote or predicting.'),
                N_('Continue opens the step that is waiting.'),
                N_('Progress is read from Chap, so a colleague sees the same.'),
                N_('Start a new setup to import new data.'),
            ],
        }),
        stepSlide({
            title: N_('Import data from DHIS2'),
            kicker: N_('Step 1 of 4 · Data'),
            lede: N_('Start with the data: what to predict, for which places and which periods.'),
            video: 'data-import',
            caption: N_('Importing monthly dengue data from a DHIS2 demo database'),
            points: [
                N_('Name the data, and choose weekly or monthly.'),
                N_('Choose the first and the last period.'),
                N_('Choose the places, for example every province.'),
                N_('Or choose data you imported before.'),
            ],
        }),
        stepSlide({
            title: N_('Columns the models need'),
            kicker: N_('Step 1 of 4 · Data'),
            lede: N_('Models find their data by column name. The app fills in the columns that let the most models run.'),
            video: 'data-columns',
            caption: N_('Picking the DHIS2 data for each column'),
            points: [
                N_('Here that is cases, rainfall, temperature and population. It depends on the models installed.'),
                N_('For each one, you pick the DHIS2 data item.'),
                N_('Model support shows how many models can use the data.'),
                N_('Create the dataset, and the next step opens.'),
            ],
        }),
        stepSlide({
            title: N_('Choose models to evaluate'),
            kicker: N_('Step 2 of 4 · Evaluate'),
            lede: N_('Chap hides the most recent weeks or months, lets each model predict them, and compares the predictions with what was reported.'),
            video: 'evaluate-models',
            caption: N_('Choosing three models and starting the evaluation'),
            points: [
                N_('Pick models in a list that says what each one uses.'),
                N_('Each model starts with its default hyperparameters.'),
                N_('Simple baseline models are evaluated as well. You do not pick them.'),
                N_('You can leave the page. Results come in as models finish.'),
            ],
        }),
        stepSlide({
            title: N_('Results compared with a baseline'),
            kicker: N_('Step 2 of 4 · Evaluate'),
            lede: N_('A baseline model follows a simple rule and uses only past cases. A useful model should do better.'),
            video: 'evaluate-results',
            caption: N_('The results of the evaluation, compared with a baseline model'),
            points: [
                N_('Each score is shown as better (green) or worse (red) than the baseline.'),
                N_('A model that failed is listed, with its logs.'),
                N_('Promote a model from its row, or go on to the next step.'),
            ],
        }),
        stepSlide({
            title: N_('Your own hyperparameters'),
            kicker: N_('Step 2 of 4 · Evaluate · if you want to'),
            lede: N_('Hyperparameters are settings a model takes before it learns from the data. A modeling package with its hyperparameters chosen is a configured model.'),
            video: 'evaluate-hyperparameters',
            caption: N_('Setting your own hyperparameters for one model'),
            points: [
                N_('Open a model’s hyperparameters to see the choices it has.'),
                N_('Set your own. Chap saves them as a new configured model.'),
                N_('Automatic tuning shows as “coming soon”: it is not there yet.'),
            ],
        }),
        stepSlide({
            title: N_('The evaluation setup'),
            kicker: N_('Step 2 of 4 · Evaluate · if you want to'),
            lede: N_('The evaluation setup says how far ahead each model predicts, and how many times Chap tests it.'),
            video: 'evaluate-setup',
            caption: N_('Changing how far ahead the models predict'),
            points: [
                N_('Chap’s defaults are filled in, so you can leave it as it is.'),
                N_('Changing the settings makes a new evaluation setup.'),
                N_('Results can only be compared within one setup, so each setup has its own.'),
            ],
        }),
        stepSlide({
            title: N_('Checks before promoting a model'),
            kicker: N_('Step 3 of 4 · Promote'),
            lede: N_('Promoting a model makes it the one that produces your predictions. Before you do, the page answers two questions.'),
            video: 'promote-checks',
            caption: N_('Checking a model before promoting it'),
            points: [
                N_('Does it beat a simple baseline, and by how much?'),
                N_('Is it right about how sure it is? About 80% of what happened should fall inside its 80% band.'),
                N_('What it predicted next to what happened, for all places or one.'),
                N_('The checks inform. They do not stop you from promoting.'),
            ],
        }),
        stepSlide({
            title: N_('Signals, DHIS2 output and a name'),
            kicker: N_('Step 3 of 4 · Promote'),
            lede: N_('Then say what should happen with the predictions, and promote the model.'),
            video: 'promote-setup',
            caption: N_('Choosing a signal policy and promoting the model'),
            points: [
                N_('A signal policy turns each prediction into signals for someone to review. Optional.'),
                N_('Choose the DHIS2 data elements for the results now, or at the first import. Optional.'),
                N_('Name the prediction setup and promote. Nothing runs until someone starts a prediction.'),
            ],
        }),
        stepSlide({
            title: N_('Run a prediction'),
            kicker: N_('Step 4 of 4 · Predict'),
            lede: N_('The promoted model is ready. Someone still starts each prediction.'),
            video: 'predict-run',
            caption: N_('Running a prediction and opening the finished run'),
            points: [
                N_('Click Run prediction on the Predict step.'),
                N_('Choose the last month of data to use.'),
                N_('Open the run when it has finished: a forecast for each place.'),
            ],
        }),
        stepSlide({
            title: N_('Review the signals of a run'),
            kicker: N_('Step 4 of 4 · Predict'),
            lede: N_('Signals start as pending. A person approves or declines each one. Importing the run into DHIS2 does not depend on this review yet.'),
            video: 'predict-review',
            caption: N_('Reviewing the signals of a prediction run'),
            points: [
                N_('See the forecast and the thresholds behind each signal.'),
                N_('Approve or decline one place, or many at once by level.'),
            ],
        }),
        stepSlide({
            title: N_('Keep checking the model against the baseline'),
            kicker: N_('Step 4 of 4 · Predict'),
            lede: N_('An evaluation only describes the past. Each prediction run is scored too, once a later run brings in the real numbers.'),
            video: 'predict-monitoring',
            caption: N_('Prediction runs scored against the baseline model'),
            points: [
                N_('Grey dots: the evaluation.'),
                N_('Blue dots: prediction runs, each scored once a later run brings in the real numbers.'),
                N_('Above zero the model did better than the baseline, below zero worse.'),
            ],
        }),
        {
            title: N_('What the stories ask for'),
            part: 1,
            steps: DONE_WHEN.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('User stories')}
                        title={i18n.t('What the stories ask for')}
                        lede={i18n.t('Each story says when it is done. Here is how far the prototype gets.')}
                    />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col">{i18n.t('Story')}</th><th scope="col">{i18n.t('Done when')}</th><th scope="col">{i18n.t('The prototype')}</th></tr>
                        </thead>
                        <tbody>
                            {DONE_WHEN.map((row, index) => (
                                <tr key={row.asks} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>
                                    <th scope="row">{i18n.t(row.story)}</th>
                                    <td>{i18n.t(row.asks)}</td>
                                    <td>{i18n.t(row.prototype)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: N_('Not in the prototype yet'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('Not in the prototype yet')}
                        lede={i18n.t('The prototype uses only what Chap and the Modeling App already have. These are left for later:')}
                    />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Configuring and tuning the models automatically.'),
                            i18n.t('Roles: every step works the same for whoever opens it.'),
                            i18n.t('A notification when an evaluation has finished.'),
                            i18n.t('Predictions that run on a schedule. A schedule can be saved, but nothing runs it yet.'),
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={i18n.t(PARTS[2])} question={i18n.t('Would this be an improvement, and what else should we look into?')} />,
        },
        {
            title: N_('Questions to you'),
            part: 2,
            steps: 6,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Discuss')} title={i18n.t('Questions to you')} />
                    <Points
                        step={step}
                        items={[
                            i18n.t('Would this flow be an improvement on the Modeling App today? For whom?'),
                            i18n.t('What is missing, or what else should we look into?'),
                            i18n.t('Step 4 has no user story yet. Which should it have: reviewing signals, checking a model in use, or something else?'),
                            i18n.t('Which step would you change first, and how?'),
                            i18n.t('Should the Evaluate step suggest which models to try?'),
                            i18n.t('Should promoting a model that fails a check ask you to confirm?'),
                            i18n.t('Who in your team would do each step?'),
                        ]}
                    />
                </>
            ),
        },
        ...FEEDBACK_QUESTIONS.map((question, index) => ({
            title: `Your feedback ${index + 1}`,
            part: 2,
            live: [question],
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('From your phone: {{number}} of {{total}}', { number: index + 1, total: FEEDBACK_QUESTIONS.length })} />
                    <LivePoll question={question} />
                </>
            ),
        })),
    ],
};
