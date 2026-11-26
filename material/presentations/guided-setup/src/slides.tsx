import { Card, Cards, Feature, Heading, LiveJoin, LiveJoinedCount, LivePoll, Note, Points, Reveal, SectionSlide, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as modelingAppFlow } from '@learning-material/modeling-app-flow/slides';
import { FEEDBACK_QUESTIONS } from './questions';

// A walk through the guided setup, a prototype on the chap-frontend branch eas/feat/clim-1752-modeling-workflow
// (CLIM-1752), step by step, for feedback. Each step has a screen recording from src/videos/ (how they were made:
// RECORDING.md); a slide shows "Recording to come" until its clip is there.
const VIDEOS = import.meta.glob<string>('./videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const clip = (name: string): string | undefined => VIDEOS[`./videos/${name}.mp4`];

const TITLE = 'A guided setup in the Modeling App';
const LABEL = 'Proposal';
const PARTS = ['Background', 'The four steps', 'Your feedback'];

const STEPS = [
    { name: 'Data', text: 'Choose data you imported, or import it from DHIS2.' },
    { name: 'Evaluate', text: 'Try models on past data, next to simple baseline models.' },
    { name: 'Promote', text: 'Choose the model that makes your predictions.' },
    { name: 'Predict', text: 'Run predictions, review their signals, and keep checking the model.' },
];

// The two user stories that cover steps 1 to 3, quoted from github.com/dhis2-chap/user-stories (modeling-app.yaml, read
// 25 November 2026). Both are planned: where the team wants to get to.
const USER_STORIES = 'https://github.com/dhis2-chap/user-stories';
/** The guide on this site that lists the stories and has a form to propose one. */
const USER_STORIES_PAGE = '../../guides/user-stories/';
const STORIES = [
    {
        title: 'Start an evaluation',
        reader: 'An analyst at the ministry of health or elsewhere',
        goal: 'Choose the disease to predict, the covariates available in my instance and the candidate models, and start an evaluation of them.',
        steps: 'Steps 1 and 2: Data, Evaluate',
    },
    {
        title: 'Judge the evaluations',
        reader: 'An analyst or modeller at the ministry of health',
        goal: 'See whether any evaluated model is good enough for my decision, and promote it to a prediction setup.',
        steps: 'Steps 2 and 3: Evaluate, Promote',
    },
];

/** What each story says it needs ("done when"), next to what the prototype does. */
const DONE_WHEN = [
    { story: 'Start an evaluation', asks: 'An evaluation is running for every candidate model on my data.', prototype: 'Yes: every model you picked is evaluated, and the baselines too.' },
    { story: 'Start an evaluation', asks: 'It is clear in the app when it is done, maybe with an email as an option.', prototype: 'Partly: the Evaluate page counts the models still running. No email or other notification yet.' },
    { story: 'Judge the evaluations', asks: 'Every model is shown against the baselines, and the docs say what the comparison means.', prototype: 'Partly: against one baseline at a time, which you can switch. The user guides do not explain the comparison yet.' },
    { story: 'Judge the evaluations', asks: 'I can tell which model, if any, to promote, and have done so.', prototype: 'Partly: two checks and a chart, the same for every decision. They do not stop you promoting a model that fails them.' },
];

/** The four steps in a row, shown one at a time. */
const FourSteps = ({ step }: { step: number }) => (
    <div className="flow flow-4">
        {STEPS.flatMap((item, index) => {
            const hidden = index > step;
            const box = (
                <div key={item.name} className={hidden ? 'flow-step reveal-hidden' : 'flow-step'} aria-hidden={hidden || undefined}>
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
            <Heading kicker={kicker} title={title} lede={lede} />
            <Feature step={step} src={clip(video)} caption={caption} points={points} />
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
                    eyebrow="DHIS2 Modeling App · Proposal for feedback · 26 November 2026"
                    title={TITLE}
                    lede="The ideas come from internal discussions of recent feedback. This is a working prototype, not a release. We would like your feedback, and to develop it together with you."
                    parts={PARTS}
                />
            ),
        },
        {
            title: 'Answer from your phone',
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading
                            kicker="Before we start"
                            title="Answer from your phone"
                            lede="Scan the code now and keep the page open. At the end you answer two short questions about the flow."
                        />
                        <Note>Anonymous: no name is saved. On a laptop, open the link we paste in the chat.</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },
        ...takeSlides(modelingAppFlow, ['Recent feedback on the Modeling App'], 0),
        {
            title: 'Four steps from DHIS2 data to predictions',
            part: 0,
            steps: STEPS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        title="Four steps from DHIS2 data to predictions"
                        lede="Today you find your way through datasets, evaluations, models and prediction setups yourself, in the right order. The guided setup takes you through them in order. The detailed pages stay, under All tools."
                    />
                    <FourSteps step={step} />
                </>
            ),
        },
        {
            title: 'The user stories behind the flow',
            part: 0,
            steps: STORIES.length,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker="User stories"
                        title="The user stories behind the flow"
                        lede="A user story says who needs to do what, and when it is done. Two of the team’s stories cover steps 1 to 3; different people may do them."
                    />
                    <Cards columns={2}>
                        <Reveal step={step}>
                            {STORIES.map(story => (
                                <Card key={story.title} title={story.title}>
                                    <p className="muted">{story.reader}</p>
                                    <p>“{story.goal}”</p>
                                    <p><strong>{story.steps}</strong></p>
                                </Card>
                            ))}
                        </Reveal>
                    </Cards>
                    {step >= STORIES.length && (
                        <Note>
                            Both stories are marked planned: where we want to get to, not what works today. Please contribute your user stories on the{' '}
                            <a href={USER_STORIES_PAGE}>user stories page</a>, where you can see them all and propose one, or in{' '}
                            <a href={USER_STORIES}>github.com/dhis2-chap/user-stories</a>.
                        </Note>
                    )}
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={PARTS[1]} question="One example, from DHIS2 data to reviewed signals." />,
        },
        stepSlide({
            title: 'Your setups',
            kicker: 'Start page',
            lede: 'The app opens on your setups: each set of imported data is one. The example we follow is already at the last step here.',
            video: 'overview',
            caption: 'The start page of the guided setup, with demo data',
            points: [
                'A tag shows how far each setup has come, for example ready to promote or predicting.',
                'Continue opens the step that is waiting.',
                'Progress is read from Chap, so a colleague sees the same.',
                'Start a new setup to import new data.',
            ],
        }),
        stepSlide({
            title: 'Import data from DHIS2',
            kicker: 'Step 1 of 4 · Data',
            lede: 'Start with the data: what to predict, for which places and which periods.',
            video: 'data-import',
            caption: 'Importing monthly dengue data from a DHIS2 demo database',
            points: [
                'Name the data, and choose weekly or monthly.',
                'Choose the first and the last period.',
                'Choose the places, for example every province.',
                'Or choose data you imported before.',
            ],
        }),
        stepSlide({
            title: 'Columns the models need',
            kicker: 'Step 1 of 4 · Data',
            lede: 'Models find their data by column name. The app fills in the columns that let the most models run.',
            video: 'data-columns',
            caption: 'Picking the DHIS2 data for each column',
            points: [
                'Here that is cases, rainfall, temperature and population. It depends on the models installed.',
                'For each one, you pick the DHIS2 data item.',
                'Model support shows how many models can use the data.',
                'Create the dataset, and the next step opens.',
            ],
        }),
        stepSlide({
            title: 'Choose models to evaluate',
            kicker: 'Step 2 of 4 · Evaluate',
            lede: 'Chap hides the most recent weeks or months, lets each model predict them, and compares the predictions with what was reported.',
            video: 'evaluate-models',
            caption: 'Choosing three models and starting the evaluation',
            points: [
                'Pick models in a list that says what each one uses.',
                'Each model starts with its default hyperparameters.',
                'Simple baseline models are evaluated as well. You do not pick them.',
                'You can leave the page. Results come in as models finish.',
            ],
        }),
        stepSlide({
            title: 'Results compared with a baseline',
            kicker: 'Step 2 of 4 · Evaluate',
            lede: 'A baseline model follows a simple rule and uses only past cases. A useful model should do better.',
            video: 'evaluate-results',
            caption: 'The results of the evaluation, compared with a baseline model',
            points: [
                'Each score is shown as better (green) or worse (red) than the baseline.',
                'A model that failed is listed, with its logs.',
                'Promote a model from its row, or go on to the next step.',
            ],
        }),
        stepSlide({
            title: 'Your own hyperparameters',
            kicker: 'Step 2 of 4 · Evaluate · if you want to',
            lede: 'Hyperparameters are settings a model takes before it learns from the data. A modeling package with its hyperparameters chosen is a configured model.',
            video: 'evaluate-hyperparameters',
            caption: 'Setting your own hyperparameters for one model',
            points: [
                'Open a model’s hyperparameters to see the choices it has.',
                'Set your own. Chap saves them as a new configured model.',
                'Automatic tuning shows as “coming soon”: it is not there yet.',
            ],
        }),
        stepSlide({
            title: 'The evaluation setup',
            kicker: 'Step 2 of 4 · Evaluate · if you want to',
            lede: 'The evaluation setup says how far ahead each model predicts, and how many times Chap tests it.',
            video: 'evaluate-setup',
            caption: 'Changing how far ahead the models predict',
            points: [
                'Chap’s defaults are filled in, so you can leave it as it is.',
                'Changing the settings makes a new evaluation setup.',
                'Results can only be compared within one setup, so each setup has its own.',
            ],
        }),
        stepSlide({
            title: 'Checks before promoting a model',
            kicker: 'Step 3 of 4 · Promote',
            lede: 'Promoting a model makes it the one that produces your predictions. Before you do, the page answers two questions.',
            video: 'promote-checks',
            caption: 'Checking a model before promoting it',
            points: [
                'Does it beat a simple baseline, and by how much?',
                'Is it right about how sure it is? About 80% of what happened should fall inside its 80% band.',
                'What it predicted next to what happened, for all places or one.',
                'The checks inform. They do not stop you from promoting.',
            ],
        }),
        stepSlide({
            title: 'Signals, DHIS2 output and a name',
            kicker: 'Step 3 of 4 · Promote',
            lede: 'Then say what should happen with the predictions, and promote the model.',
            video: 'promote-setup',
            caption: 'Choosing a signal policy and promoting the model',
            points: [
                'A signal policy turns each prediction into signals for someone to review. Optional.',
                'Choose the DHIS2 data elements for the results now, or at the first import. Optional.',
                'Name the prediction setup and promote. Nothing runs until someone starts a prediction.',
            ],
        }),
        stepSlide({
            title: 'Run a prediction',
            kicker: 'Step 4 of 4 · Predict',
            lede: 'The promoted model is ready. Someone still starts each prediction.',
            video: 'predict-run',
            caption: 'Running a prediction and opening the finished run',
            points: [
                'Click Run prediction on the Predict step.',
                'Choose the last month of data to use.',
                'Open the run when it has finished: a forecast for each place.',
            ],
        }),
        stepSlide({
            title: 'Review the signals of a run',
            kicker: 'Step 4 of 4 · Predict',
            lede: 'Signals start as pending. A person approves or declines each one. Importing the run into DHIS2 does not depend on this review yet.',
            video: 'predict-review',
            caption: 'Reviewing the signals of a prediction run',
            points: [
                'See the forecast and the thresholds behind each signal.',
                'Approve or decline one place, or many at once by level.',
            ],
        }),
        stepSlide({
            title: 'Keep checking the model against the baseline',
            kicker: 'Step 4 of 4 · Predict',
            lede: 'An evaluation only describes the past. Each prediction run is scored too, once a later run brings in the real numbers.',
            video: 'predict-monitoring',
            caption: 'Prediction runs scored against the baseline model',
            points: [
                'Grey dots: the evaluation.',
                'Blue dots: prediction runs, each scored once a later run brings in the real numbers.',
                'Above zero the model did better than the baseline, below zero worse.',
            ],
        }),
        {
            title: 'What the stories ask for',
            part: 1,
            steps: DONE_WHEN.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker="User stories"
                        title="What the stories ask for"
                        lede="Each story says when it is done. Here is how far the prototype gets."
                    />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col">Story</th><th scope="col">Done when</th><th scope="col">The prototype</th></tr>
                        </thead>
                        <tbody>
                            {DONE_WHEN.map((row, index) => (
                                <tr key={row.asks} className={index > step ? 'reveal-hidden' : undefined} aria-hidden={index > step || undefined}>
                                    <th scope="row">{row.story}</th>
                                    <td>{row.asks}</td>
                                    <td>{row.prototype}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: 'Not in the prototype yet',
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading
                        title="Not in the prototype yet"
                        lede="The prototype uses only what Chap and the Modeling App already have. These are left for later:"
                    />
                    <Points
                        step={step}
                        items={[
                            'Configuring and tuning the models automatically.',
                            'Roles: every step works the same for whoever opens it.',
                            'A notification when an evaluation has finished.',
                            'Predictions that run on a schedule. A schedule can be saved, but nothing runs it yet.',
                        ]}
                    />
                </>
            ),
        },
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={PARTS[2]} question="Would this be an improvement, and what else should we look into?" />,
        },
        {
            title: 'Questions to you',
            part: 2,
            steps: 6,
            content: ({ step }) => (
                <>
                    <Heading kicker="Discuss" title="Questions to you" />
                    <Points
                        step={step}
                        items={[
                            'Would this flow be an improvement on the Modeling App today? For whom?',
                            'What is missing, or what else should we look into?',
                            'Step 4 has no user story yet. Which should it have: reviewing signals, checking a model in use, or something else?',
                            'Which step would you change first, and how?',
                            'Should the Evaluate step suggest which models to try?',
                            'Should promoting a model that fails a check ask you to confirm?',
                            'Who in your team would do each step?',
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
                    <Heading kicker="Your feedback" title={`From your phone: ${index + 1} of ${FEEDBACK_QUESTIONS.length}`} />
                    <LivePoll question={question} />
                </>
            ),
        })),
    ],
};
