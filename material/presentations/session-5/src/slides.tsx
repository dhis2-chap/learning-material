import { Fragment, type ReactNode } from 'react';
import {
    Goals, Heading, i18n, N_, Note, Quiz, rich, SectionSlide, takeSlides,
    TaskFeedback, TitleSlide, useExporting, type Presentation, type QuizQuestion, type Slide,
} from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { presentation as session3 } from '@learning-material/session-3/slides';
import { presentation as backtestParameters } from '@learning-material/backtest-parameters/slides';
import { BACKTEST_QUESTIONS, DATA_FEEDBACK, EVALUATION_FEEDBACK, FORMAT_FEEDBACK, REQUESTS, RESULTS, SETUP_FEEDBACK } from './questions';
import { DecisionName, LabelPicker } from './LabelPicker';
import { OpenModelingApp } from './OpenModelingApp';
import { EvaluationPlot } from './EvaluationPlot';
import { ProgressCheck } from './ProgressCheck';
import type { Task } from './progress';

const TITLE = N_('Practice on model evaluation');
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

/** The extra climate data elements in the training DHIS2, for the play-around at the end. Names as in DHIS2. */
const EXTRA_COVARIATES = ['Training - Precipitation (weekly total)', 'Training - Relative humidity (weekly mean)'];
/** The training Open Geo Service, which made the two extra covariates. Open to read; nothing to sign in to. */
const OPEN_GEO_SERVICE = 'https://chap-learning.edvinas.no/geoservice/';

/** The user stories guide, which lists what the team works from. */
const USER_STORIES_PAGE = '../../guides/user-stories/';
const PARTS = [N_('Recap'), N_('The data'), N_('Two models'), N_('The decision')];


function Hint({ title, children }: { title: string; children: ReactNode }) {
    const exporting = useExporting();
    return <details className="task-hint" open={exporting || undefined}><summary>{title}</summary><div className="task-hint-body">{children}</div></details>;
}


function feedbackSlide(part: number, title: string, feedback: typeof DATA_FEEDBACK): Slide {
    return {
        title,
        part,
        content: () => (
            <>
                <Heading kicker={i18n.t('Your experience in the Modeling App')} title={i18n.t(title)}
                    lede={i18n.t('Tell us anything about this task, good or bad: what worked, what was unclear, where you got stuck, what you would change.')} />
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
    data: N_('Open the trainer’s setup, “Example dengue staffing”, with the button below. Its data is imported and its evaluation has finished, so you can do Tasks 2 and 3 by reading it. Do not change it. In the feedback, choose “Continued with the Example”.'),
    evaluate: N_('If your evaluation failed or is still running, open the trainer’s setup with the button below and read its comparison with a baseline instead, for the two models of the task. Yours may finish while you do. In the feedback, choose “Continued with the Example”.'),
    setup: N_('Decide from the trainer’s setup, which the button below opens, looking at the two models of the task. Do not create a prediction setup in it: others use it too.'),
};

const Stuck = ({ task }: { task: Task }) => (
    <Hint title={i18n.t('Didn’t manage?')}><p>{i18n.t(STUCK[task])}</p><OpenModelingApp target="example" /></Hint>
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
const backtestQuiz = (questions: QuizQuestion[]): Slide[] => questions.map((question, index) => ({
    title: `Backtest parameters: question ${index + 1}`,
    part: 2,
    content: () => (
        <>
            <Heading kicker={i18n.t('Backtest parameters')} title={i18n.t('Question {{number}} of {{total}}', { number: index + 1, total: questions.length })} />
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
                lede={i18n.t('Practicing the material on evaluation from the first three sessions.')} />,
        },
        {
            title: N_('How this session works'),
            content: () => (
                <>
                    <Heading title={i18n.t('How this session works')}
                        lede={i18n.t('We have set up everything for this session. You need only a web browser, where you will use the Modeling App.')} />
                    <div className="flow">
                        {SETUP.map(([name, text], index) => (
                            <Fragment key={name}>
                                {index > 0 && <span className="flow-arrow" aria-hidden>→</span>}
                                <div className="flow-step"><p><strong>{i18n.t(name)}</strong></p><p>{i18n.t(text)}</p></div>
                            </Fragment>
                        ))}
                    </div>
                    <Note>{i18n.t('The tasks say what you want to find out, not which buttons to press: we want to learn whether the Modeling App leads you there. If you need help, ask in {{channel}} on the DHIS2 Slack. The channel is open, so anyone can join it.', { channel: '#climate-webinar-series' })}</Note>
                </>
            ),
        },
        {
            title: N_('This session step by step'),
            content: () => (
                <>
                    <Heading title={i18n.t('This session step by step')}
                        lede={i18n.t('About 45 minutes, plus waiting while Chap runs your evaluation. After each task, tell us how it went, even if you stopped. Your answers reach the team without your name.')} />
                    <Goals items={[
                        rich(i18n.t('<strong>Recap.</strong> Three ideas from earlier sessions.')),
                        rich(i18n.t('<strong>Task 1, the data.</strong> Bring in the weekly dengue cases of every province, with what the models need.')),
                        rich(i18n.t('<strong>Task 2, two models.</strong> See what the backtest parameters do. Then evaluate two models in the Modeling App, compare them with a simple baseline model, and answer a few questions on the results.')),
                        rich(i18n.t('<strong>Task 3, the decision.</strong> Decide whether one of them is good enough to use, and if so, create a prediction setup.')),
                        rich(i18n.t('<strong>If you want, try more on your own.</strong> For example more climate covariates, also from Open Geo Service.')),
                    ]} />
                </>
            ),
        },
        {
            title: N_('What is already in the training DHIS2'),
            content: () => (
                <>
                    <Heading title={i18n.t('What is already in the training DHIS2')}
                        lede={i18n.t('You do not need to prepare any data. The training DHIS2 already has what the tasks need, in three data elements.')} />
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
                question={i18n.t('Four ideas the tasks build on: the model terms, what a backtest does, the four baseline models and selection bias.')} />,
        },
        ...takeSlides(session2, ['The model terms in one picture'], 0),
        ...takeSlides(backtestParameters, ['What a backtest does'], 0),
        ...takeSlides(session1, ['Four baseline models'], 0),
        ...takeSlides(session3, ['What we mean by selection bias'], 0),
        taskStart(1, 1, N_('Start of Task 1'), N_('Bring in the data'),
            N_('The recap is done and the tasks start. You do each task in the Modeling App, then come back to this workbook to check it and tell us how it went.')),
        {
            title: N_('Bring in the data for your decision'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 1 of 3 · In the Modeling App')} title={i18n.t('Bring in the data for your decision')}
                        lede={i18n.t('To see when dengue season starts, you need every province’s cases, week by week. One of the two models you want to try, MSTL + ARIMA + RF residual, also uses air temperature and population.')} />
                    <Goals items={[
                        i18n.t('Weekly dengue cases for every province, from week 1 of 2018 to week 46 of 2026.'),
                        i18n.t('Air temperature and population for the same weeks and provinces.'),
                        rich(i18n.t('A setup of your own, named <name/>. The button below fills in this name: keep it as it is.'), { name: <DecisionName /> }),
                    ]} />
                    <p>{i18n.t('Start a new decision support setup, bring in this data and import it.')}</p>
                    <OpenModelingApp target="new" />
                    <Hint title={i18n.t('Hint for finding the data')}>
                        <p>{i18n.t('The training data elements start with “Training -”. Columns for more models, such as air temperature and population, are added on the right before you import.')}</p>
                    </Hint>
                </>
            ),
        },
        checkSlide(1, 'data', N_('Check your data'),
            N_('This is what Chap saved from your import. Fix what is marked in the Modeling App, then check again.')),
        feedbackSlide(1, N_('How did the data import go?'), DATA_FEEDBACK),
        taskStart(2, 2, N_('Start of Task 2'), N_('Evaluate two models'),
            N_('Your data is in. First, the settings Chap needs to test a model on past data, and two questions on them. The pictures use months: read each month as a week. Then the task.')),
        ...takeSlides(backtestParameters, ['Forecast periods', 'Number of splits', 'Step between splits', 'Number of training runs', 'Try the backtest parameters', 'Enough splits to estimate selection bias'], 2),
        ...backtestQuiz(BACKTEST_QUESTIONS),
        {
            title: N_('Evaluate two models'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 2 of 3 · In the Modeling App')} title={i18n.t('Evaluate two models')}
                        lede={rich(i18n.t('Go to the Modeling App and evaluate two models in your setup, <name/>: <strong>MSTL + AutoARIMA</strong> and <strong>MSTL + ARIMA + RF residual</strong>. Choose the settings you think fit.'), { name: <DecisionName /> })} />
                    <p>{i18n.t('When the evaluation has finished, try to answer these questions from the results. After the check, this workbook asks what you found.')}</p>
                    <Goals items={[
                        i18n.t('How well did they forecast up to four weeks ahead, the notice you need to get staff ready?'),
                        i18n.t('Did they forecast better than a simple baseline model?'),
                        i18n.t('Is the better model really better, or could its lead be luck?'),
                    ]} />
                    <p>{i18n.t('Chap may need some time: you can leave the page and come back.')}</p>
                    <OpenModelingApp target="evaluate" />
                    <Hint title={i18n.t('Hint for setting up the evaluation')}>
                        <p>{i18n.t('Forecast 4 periods ahead: with weekly data, that is 4 weeks. Chap needs at least 31 splits to estimate selection bias for 4 periods. 35 splits with a step of 1 take about 10 minutes, longer when others are evaluating at the same time.')}</p>
                    </Hint>
                </>
            ),
        },
        checkSlide(2, 'evaluate', N_('Check your evaluation'),
            N_('An evaluation shows here once it has finished. The check repeats every 30 seconds while this slide is open.')),
        {
            title: N_('Look through your evaluation'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('After Task 2')} title={i18n.t('Look through your evaluation')}
                        lede={i18n.t('What each model forecast in your evaluation, against the cases that were reported. Look at a few provinces, and at less notice, before you answer the questions on the next slide.')} />
                    <EvaluationPlot />
                    <OpenModelingApp target="evaluate" text={i18n.t('Open your evaluation in the Modeling App')} />
                </>
            ),
        },
        {
            title: N_('What you found in the evaluation'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('After Task 2')} title={i18n.t('What you found in the evaluation')}
                        lede={i18n.t('Answer from what you saw in your evaluation. This is not a test: we want to know how you read the results.')} />
                    <TaskFeedback {...RESULTS} />
                </>
            ),
        },
        feedbackSlide(2, N_('How did the evaluation go?'), EVALUATION_FEEDBACK),
        taskStart(3, 3, N_('Start of Task 3'), N_('Decide whether to use a model'),
            N_('You have seen how the two models did. Now the decision.')),
        {
            title: N_('Decide whether to use a model'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 3 of 3 · In the Modeling App')} title={i18n.t('Decide whether to use a model')}
                        lede={i18n.t('Look again at the evaluation of the better of the two models. Would you use it to tell you when to get extra staff ready?')} />
                    <Goals items={[
                        i18n.t('Does it beat the baseline?'),
                        rich(i18n.t('How much of its lead is expected on new data? See <strong>Selection bias</strong> under the evaluation table.')),
                        i18n.t('How do its evaluation plots look to you?'),
                        i18n.t('Does it seem good enough to be a candidate for actual predictions?'),
                    ]} />
                    <p>{rich(i18n.t('Would you make a prediction setup with it? If so, create one in <name/>. You do not need to run a prediction. If not, hold off: that is a decision too.'), { name: <DecisionName /> })}</p>
                    <OpenModelingApp target="model" />
                    <Hint title={i18n.t('Hint for creating a prediction setup')}>
                        <p>{i18n.t('In your setup, continue to create a prediction setup. There you can see a model’s past forecasts next to the reported cases. Leave signals and DHIS2 output empty.')}</p>
                    </Hint>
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
            title: N_('Try more on your own'),
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('If you want')} title={i18n.t('Try more on your own')}
                        lede={i18n.t('The tasks are done. If you have time, try more on your own. Nothing here is checked.')} />
                    <Goals items={[
                        rich(i18n.t('<strong>More climate covariates.</strong> The training DHIS2 also has precipitation and humidity: <strong>{{precipitation}}</strong> and <strong>{{humidity}}</strong>. Bring them into a new setup and evaluate MSTL + ARIMA + RF residual with them. Does it do better than with air temperature alone?', { precipitation: EXTRA_COVARIATES[0], humidity: EXTRA_COVARIATES[1] })),
                        rich(i18n.t('<strong>Open Geo Service.</strong> The two came from the climate data in the training <link>Open Geo Service</link>. Open Datasets to see it on a map, with temperature, rainfall and humidity for Lao PDR. Session 4 shows how it brings such data into DHIS2.'), { link: <a href={OPEN_GEO_SERVICE} target="_blank" rel="noreferrer" /> }),
                        i18n.t('Would the better model’s forecasts have given you four weeks’ notice? Pick a province and look at the weeks before cases rose.'),
                    ]} />
                </>
            ),
        },
        {
            title: N_('Thank you'),
            part: 3,
            content: () => (
                <Heading title={i18n.t('Thank you')}
                    lede={i18n.t('You checked whether a forecast could tell your province when to get extra staff ready. Thank you for telling us how it went: in Session 6, on 17 December, we go through what you told us.')} />
            ),
        },
    ],
};
