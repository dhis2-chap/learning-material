import { Fragment, type ReactNode } from 'react';
import {
    Goals, Heading, i18n, N_, Note, Quiz, rich, SectionSlide, takeSlides,
    TaskFeedback, TitleSlide, useExporting, type Presentation, type QuizQuestion, type Slide,
} from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { presentation as backtestParameters } from '@learning-material/backtest-parameters/slides';
import { CONCEPT_QUESTIONS, DATA_FEEDBACK, EVALUATION_FEEDBACK, FORMAT_FEEDBACK, GUESS, REQUESTS, SETUP_FEEDBACK } from './questions';
import { DecisionName, LabelPicker } from './LabelPicker';
import { OpenModelingApp } from './OpenModelingApp';
import { ProgressCheck } from './ProgressCheck';
import type { Task } from './progress';

const TITLE = N_('Trying the decision support setup');
const LABEL = N_('Session 5');
/** The data elements the tasks use in the training DHIS2, by what they hold. Their names are as in DHIS2, so not translated. */
const DATA_ELEMENTS: [string, string][] = [
    [N_('Dengue cases, weekly'), 'Training - Dengue cases (simulated)'],
    [N_('Air temperature, weekly mean'), 'Training - Air temperature (weekly mean)'],
    [N_('Population'), 'Training - Population'],
];

/** What is set up for the session, in the order the participant meets it. */
const SETUP: [string, string][] = [
    [N_('This workbook'), N_('Gives you each task, checks what you did, and asks how it went. Keep it open in its own tab.')],
    [N_('The Modeling App'), N_('Where you do the tasks, in a training DHIS2 set up for this session with the data already in. A button on each task signs you in.')],
    [N_('Chap'), N_('Runs the models when you evaluate them. The training DHIS2 is connected to a training Chap.')],
];

/** The user stories guide, which lists what the team works from. */
const USER_STORIES_PAGE = '../../guides/user-stories/';
const PARTS = [N_('Recap'), N_('The data'), N_('Two models'), N_('The decision')];


function Hint({ title, children }: { title: string; children: ReactNode }) {
    const exporting = useExporting();
    return <details open={exporting || undefined}><summary>{title}</summary>{children}</details>;
}


function feedbackSlide(part: number, title: string, feedback: typeof DATA_FEEDBACK): Slide {
    return {
        title,
        part,
        content: () => (
            <>
                <Heading kicker={i18n.t('Your experience in the Modeling App')} title={i18n.t(title)} />
                <TaskFeedback {...feedback} />
            </>
        ),
    };
}

/**
 * Where to go on when a task did not work: the trainer's Example setup on the training instance, which has its data
 * imported and its evaluation finished. Each task depends on the one before, so nobody stays stuck.
 */
const STUCK: Record<Task, string> = {
    data: N_('In the Modeling App, open another setup and choose “Example dengue staffing” with 4 weeks and 35 splits, the trainer’s setup. Its data is imported and its evaluation has finished, so you can do Tasks 2 and 3 by reading it. Do not change it. In the feedback, choose “Continued with the Example”.'),
    evaluate: N_('If your evaluation failed or is still running, open “Example dengue staffing” with 4 weeks and 35 splits, the trainer’s setup, and read its comparison with a baseline instead. Yours may finish while you do. In the feedback, choose “Continued with the Example”.'),
    setup: N_('Decide from the evaluation of “Example dengue staffing” with 4 weeks and 35 splits, the trainer’s setup, without creating a prediction setup for it. In the feedback, choose “Decided using the Example”.'),
};

const Stuck = ({ task }: { task: Task }) => (
    <Hint title={i18n.t('Didn’t manage?')}><p>{i18n.t(STUCK[task])}</p></Hint>
);

function checkSlide(part: number, task: Task, title: string, lede: string): Slide {
    return {
        title,
        part,
        content: () => (
            <>
                <Heading kicker={i18n.t('What the training Chap saved')} title={i18n.t(title)} lede={i18n.t(lede)} />
                <ProgressCheck task={task} />
                <Stuck task={task} />
                <Note>{i18n.t('The team sees what Chap saved for each label, and when it was checked here. It shows us where people get stuck.')}</Note>
            </>
        ),
    };
}

/** The divider before a task, numbered by task like the task slides, so it is clear where the work in the Modeling App starts. */
function taskStart(part: number, task: number, title: string, heading: string, text: string): Slide {
    return {
        title,
        kind: 'section',
        part,
        content: () => (
            <div className="section-slide">
                <p className="section-number">{i18n.t('Task {{task}} of {{total}}', { task, total: 3 })}</p>
                <h1>{i18n.t(heading)}</h1>
                <p className="section-question">{i18n.t(text)}</p>
            </div>
        ),
    };
}

/** One question a slide, saved under its id, so trainers see which ideas were clear before people tried the app. */
const conceptQuiz = (questions: QuizQuestion[]): Slide[] => questions.map((question, index) => ({
    title: `Check the ideas: question ${index + 1}`,
    part: 0,
    content: () => (
        <>
            <Heading kicker={i18n.t('Recap')} title={i18n.t('Question {{number}} of {{total}}', { number: index + 1, total: questions.length })} />
            <Quiz id={question.id} question={question.question} options={question.options} />
        </>
    ),
}));

export const presentation: Presentation = {
    slug: 'session-5',
    title: TITLE,
    label: LABEL,
    parts: PARTS,
    // The task forms collect feedback about the app. Keep a single place to answer.
    feedback: false,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('Session 5 · Self-paced practice')} title={i18n.t(TITLE)}
                lede={i18n.t('Your province needs four weeks to get extra staff ready for dengue season. Could a forecast tell you when to start?')} />,
        },
        {
            title: N_('How this session works'),
            content: () => (
                <>
                    <Heading title={i18n.t('How this session works')}
                        lede={i18n.t('We have set up everything for this session. You need only a web browser. You do not need to have taken earlier sessions: a short recap covers what the tasks build on.')} />
                    <div className="flow">
                        {SETUP.map(([name, text], index) => (
                            <Fragment key={name}>
                                {index > 0 && <span className="flow-arrow" aria-hidden>→</span>}
                                <div className="flow-step"><p><strong>{i18n.t(name)}</strong></p><p>{i18n.t(text)}</p></div>
                            </Fragment>
                        ))}
                    </div>
                    <Note>{i18n.t('The tasks say what you want to find out, not which buttons to press: we want to learn whether the Modeling App leads you there. If you need help, write to {{email}} or to Edvin on Slack.', { email: 'edvin@dhis2.org' })}</Note>
                </>
            ),
        },
        {
            title: N_('This session step by step'),
            content: () => (
                <>
                    <Heading title={i18n.t('This session step by step')}
                        lede={i18n.t('About 30 minutes, plus waiting while Chap runs your evaluation. After each task, tell us how it went, even if you stopped. Your answers reach the team without your name.')} />
                    <Goals items={[
                        rich(i18n.t('<strong>Recap.</strong> Three ideas from earlier sessions, and three questions to check them.')),
                        rich(i18n.t('<strong>Task 1, the data.</strong> Bring in the weekly dengue cases of every province, with what the models need.')),
                        rich(i18n.t('<strong>Task 2, two models.</strong> See how two models would have forecast those weeks, compared with a simple baseline model.')),
                        rich(i18n.t('<strong>Task 3, the decision.</strong> Decide whether you would use one of them, and if so, create a prediction setup.')),
                    ]} />
                </>
            ),
        },
        {
            title: N_('What is already in the training DHIS2'),
            content: () => (
                <>
                    <Heading title={i18n.t('What is already in the training DHIS2')}
                        lede={i18n.t('You do not need to prepare any data. The training DHIS2 already has what the tasks need, in three data elements. With your own DHIS2, you would first bring in the climate data, as Session 4 showed.')} />
                    <table className="progress-table data-elements">
                        <thead>
                            <tr><th>{i18n.t('What')}</th><th>{i18n.t('Data element')}</th></tr>
                        </thead>
                        <tbody>
                            {DATA_ELEMENTS.map(([what, name]) => <tr key={name}><td>{i18n.t(what)}</td><td><strong>{name}</strong></td></tr>)}
                        </tbody>
                    </table>
                    <Note>{rich(i18n.t('All three are in the data set <strong>{{dataSet}}</strong>, for the 18 provinces of Lao PDR, from week 1 of 2018 to week 46 of 2026. The dengue cases are simulated.', { dataSet: 'Chap training data (weekly)' }))}</Note>
                </>
            ),
        },
        {
            title: N_('Your label'),
            content: () => (
                <>
                    <Heading title={i18n.t('Your label')}
                        lede={i18n.t('This browser made a label for you. Everyone shares one login, so the label keeps your work apart from everyone else’s and lets this workbook find it.')} />
                    <LabelPicker />
                </>
            ),
        },
        {
            title: N_('Recap of earlier sessions'),
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t('Recap')}
                question={i18n.t('First, a recap of three ideas from earlier sessions that you need for the tasks: the model terms, what a backtest does, and the four baseline models. Then three questions to check them.')} />,
        },
        ...takeSlides(session2, ['The model terms in one picture'], 0),
        ...takeSlides(backtestParameters, ['What a backtest does'], 0),
        ...takeSlides(session1, ['Four baseline models'], 0),
        ...conceptQuiz(CONCEPT_QUESTIONS),
        taskStart(1, 1, N_('Start of Task 1'), N_('Bring in the data'),
            N_('The recap is done and the tasks start. You do each task in the Modeling App, then come back to this workbook to check it and tell us how it went.')),
        {
            title: N_('Bring in the data for your decision'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 1 of 3 · In the Modeling App')} title={i18n.t('Bring in the data for your decision')}
                        lede={i18n.t('To see when dengue season starts, you need the cases of every province, week by week, over as many years as the training data has. The two models you want to try also use air temperature, and one of them uses population.')} />
                    <Goals items={[
                        i18n.t('Weekly dengue cases for every province, from the first week of the training data to the latest.'),
                        i18n.t('Air temperature and population for the same weeks and provinces.'),
                        rich(i18n.t('A setup of your own, named <name/>. The button below fills in this name: keep it as it is.'), { name: <DecisionName /> }),
                    ]} />
                    <p>{i18n.t('Start a new decision support setup, bring in this data and import it.')}</p>
                    <OpenModelingApp target="new" />
                    <Note>{i18n.t('The training data has weekly dengue cases for the 18 provinces of Lao PDR. The case numbers are simulated: they are not real dengue cases.')}</Note>
                    <Hint title={i18n.t('Hint for finding the data')}>
                        <p>{i18n.t('The training data elements start with “Training -”. It runs from week 1 of 2018 to week 46 of 2026. Columns for more models, such as air temperature and population, are added on the right before you import.')}</p>
                    </Hint>
                    <Stuck task="data" />
                </>
            ),
        },
        checkSlide(1, 'data', N_('Check your data'),
            N_('This is what Chap saved from your import. Fix what is marked in the Modeling App, then check again.')),
        feedbackSlide(1, N_('How did the data import go?'), DATA_FEEDBACK),
        taskStart(2, 2, N_('Start of Task 2'), N_('Compare two models with a baseline'),
            N_('Your data is in. First, the settings Chap needs to test a model on past data. Then your guess, and the task.')),
        ...takeSlides(backtestParameters, ['Forecast periods', 'Number of splits', 'Step between splits', 'Number of training runs', 'Enough splits to estimate selection bias'], 2),
        {
            title: N_('Your guess before evaluating'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Before Task 2')} title={i18n.t('Your guess before evaluating')}
                        lede={i18n.t('Your data is in. Next you see how two models would have forecast it, compared with a simple baseline model. Guess first: after the task, this workbook shows your guess next to what Chap found.')} />
                    <TaskFeedback {...GUESS} />
                </>
            ),
        },
        {
            title: N_('See how two models would have done'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 2 of 3 · In the Modeling App')} title={i18n.t('See how two models would have done')}
                        lede={rich(i18n.t('Two modeling packages could suit dengue in your provinces: <strong>MSTL + ARIMA + RF residual</strong> and <strong>CHAP-EWARS Model</strong>. Before you plan staff with either of them, you want to know how they would have forecast the data you brought in.'))} />
                    <Goals items={[
                        i18n.t('Would they have warned you early enough? You need four weeks to get extra staff ready.'),
                        i18n.t('Did they forecast better than a simple baseline model?'),
                        i18n.t('Is the better model really better, or could its lead be luck?'),
                    ]} />
                    <p>{i18n.t('Evaluate them in your setup the way you think fits. Chap may need some time: you can leave the page and come back.')}</p>
                    <OpenModelingApp target="setups" />
                    <Hint title={i18n.t('Hint for setting up the evaluation')}>
                        <p>{i18n.t('Forecast 4 weeks ahead. Chap needs at least 31 splits to estimate selection bias for 4 weeks, and each split takes time: 35 splits with a step of 1 take about 8 minutes. Evaluate both packages together with the same settings.')}</p>
                    </Hint>
                    <Hint title={i18n.t('Hint for reading the scores')}>
                        <p>{i18n.t('In the evaluation table, look for “Compare with baseline”. When it is on, a positive value means your model did better on that metric, a negative value means it did worse, and zero means a tie.')}</p>
                    </Hint>
                    <Stuck task="evaluate" />
                </>
            ),
        },
        checkSlide(2, 'evaluate', N_('Check your evaluation'),
            N_('An evaluation shows here once it has finished, with the comparison and your guess. The check repeats every 30 seconds while this slide is open.')),
        feedbackSlide(2, N_('How did the comparison go?'), EVALUATION_FEEDBACK),
        taskStart(3, 3, N_('Start of Task 3'), N_('Decide whether to use a model'),
            N_('You have seen how the two models did. Now decide whether you would trust one of them to plan staff.')),
        {
            title: N_('Decide whether to use a model'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 3 of 3 · In the Modeling App')} title={i18n.t('Decide whether to use a model')}
                        lede={i18n.t('You know how the two models would have done. Would you trust one of them to tell you when to get extra staff ready? Weigh it up before you choose.')} />
                    <Goals items={[
                        i18n.t('Did it beat the baseline, and by enough to matter?'),
                        i18n.t('In a province you pick, did its past forecasts follow the reported cases better than the baseline’s?'),
                        i18n.t('Would its forecasts have given you four weeks’ notice?'),
                    ]} />
                    <p>{i18n.t('If you would use one, create a prediction setup with it, named with your label. If not, hold off: that is a decision too, and the feedback asks why.')}</p>
                    <OpenModelingApp target="setups" />
                    <Hint title={i18n.t('Hint for creating a prediction setup')}>
                        <p>{i18n.t('In your setup, continue to create a prediction setup. There you can compare a model’s past forecasts with the reported cases. Leave signals and DHIS2 output empty.')}</p>
                    </Hint>
                    <Stuck task="setup" />
                </>
            ),
        },
        checkSlide(3, 'setup', N_('Check your prediction setup'),
            N_('If you created a prediction setup, check that it uses the model you chose. If you held off, nothing shows here.')),
        feedbackSlide(3, N_('What did you decide?'), SETUP_FEEDBACK),
        {
            title: N_('Your feedback on this kind of session'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('Your feedback on this kind of session')}
                        lede={i18n.t('This session was self-paced, with tasks in the Modeling App instead of a trainer showing each step. Tell us how that worked for you, so we know whether to set up more sessions this way.')} />
                    <TaskFeedback {...FORMAT_FEEDBACK} />
                </>
            ),
        },
        {
            title: N_('Ideas and requests for the Modeling App'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('Ideas and requests for the Modeling App')}
                        lede={i18n.t('Anything else you want to tell us, or something you wish the Modeling App did? The team turns requests into user stories: short descriptions of who needs to do what, which guide what we build next.')} />
                    <TaskFeedback {...REQUESTS} />
                    <Note>{rich(i18n.t('See the user stories the team works from in <link>User stories</link>.'), { link: <a href={USER_STORIES_PAGE} target="_blank" rel="noreferrer" /> })}</Note>
                </>
            ),
        },
        {
            title: N_('Thank you'),
            part: 3,
            content: () => (
                <Heading title={i18n.t('Thank you')}
                    lede={i18n.t('Thank you for trying the decision support setup and for telling us how it went. We will review your feedback and try to make improvements where appropriate.')} />
            ),
        },
    ],
};
