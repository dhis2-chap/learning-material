import type { ReactNode } from 'react';
import {
    Card, Cards, Goals, Heading, i18n, N_, Note, reuseSlides, rich, slideHref,
    TaskFeedback, TitleSlide, useExporting, type Presentation, type Slide,
} from '@learning-material/deck';
import { chap } from './chap-data';
import { modelsByCrps } from '@learning-material/slides';
import { DATA_FEEDBACK, EVALUATION_FEEDBACK, SETUP_FEEDBACK } from './questions';
import { ProgressCheck } from './ProgressCheck';
import type { Task } from './progress';

const TITLE = N_('Trying the decision support setup');
const LABEL = N_('Session 5');
const PARTS = [N_('Decision and data'), N_('Evaluate'), N_('Prediction setup'), N_('Saved example')];
const EXAMPLE = N_('Practice with saved results');

const exampleLink = () => <a href={slideHref(presentation.slides.findIndex(slide => slide.title === EXAMPLE))} />;

function Hint({ title, children }: { title: string; children: ReactNode }) {
    const exporting = useExporting();
    return <details open={exporting || undefined}><summary>{title}</summary>{children}</details>;
}

const exampleModel = chap.data.models.find(row => row.model === chap.data.setup.model);
const exampleBaseline = chap.data.models.find(row => row.model === 'configurable_baseline_model:baseline');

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

function checkSlide(part: number, task: Task, title: string, lede: string): Slide {
    return {
        title,
        part,
        content: () => (
            <>
                <Heading kicker={i18n.t('What the training Chap saved')} title={i18n.t(title)} lede={i18n.t(lede)} />
                <ProgressCheck task={task} />
                <Note>{i18n.t('The team sees what Chap saved for each practice label, and when it was checked here. It shows us where people get stuck.')}</Note>
            </>
        ),
    };
}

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
                lede={i18n.t('Your province needs two months to get extra staff ready for dengue season. Could a forecast help you decide when to start? Try the new flow and tell us where it helps or gets in your way.')} />,
        },
        {
            title: N_('Before you start'),
            content: () => (
                <>
                    <Heading title={i18n.t('Before you start')} lede={i18n.t('Allow about 30 minutes, plus time for Chap to run your evaluation. Keep this workbook open in a second tab.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Your training account')}>
                            <p>{i18n.t('Use your invitation to sign in to DHIS2, then open the Modeling App. Put your assigned practice label at the start of each name you enter. After each task, this workbook finds your work by it. Everyone shares the training instance. Work only on your own setup.')}</p>
                        </Card>
                        <Card title={i18n.t('Your feedback')}>
                            <p>{i18n.t('Try each task before opening its hint. On the next slide, tell us how it went, even if you stopped. The team receives the answers you send with a random browser ID. Leave personal details out of comments.')}</p>
                        </Card>
                    </Cards>
                    <Note>{rich(i18n.t('If you cannot sign in, reply to your invitation for help. You can try the <example>saved example</example> while you wait.'), { example: exampleLink() })}</Note>
                </>
            ),
        },
        {
            title: N_('Bring in the data for your decision'),
            part: 0,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 1 · In the Modeling App')} title={i18n.t('Bring in the data for your decision')}
                        lede={i18n.t('Start a decision support setup for deciding when to prepare extra staff for dengue. Give the decision a name you will recognise alongside other people’s work.')} />
                    <Goals items={[
                        i18n.t('Use monthly dengue case counts for Lao provinces, January 2020 to December 2024. Include rainfall and air temperature.'),
                        i18n.t('Import the training data. Check which places and months made it into your dataset.'),
                    ]} />
                    <Hint title={i18n.t('Hint for finding and importing the data')}>
                        <p>{i18n.t('Look for “Decision support setup (experimental)” and start a new setup. For example, if your label were W17, you might call it “W17 dengue staffing”.')}</p>
                        <p>{i18n.t('Choose the Province level. Match disease_cases to Dengue cases (any), rainfall to Precipitation (CHIRPS), and mean_temperature to Air temperature (ERA5-Land). Remove the unused population column.')}</p>
                    </Hint>
                </>
            ),
        },
        checkSlide(0, 'data', N_('Check your data'),
            N_('Type your practice label to see what Chap saved from your import. Fix what is marked in the Modeling App, then check again.')),
        feedbackSlide(0, N_('How did the data import go?'), DATA_FEEDBACK),
        {
            title: N_('Compare a model with a baseline'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 2 · In the Modeling App')} title={i18n.t('Compare a model with a baseline')}
                        lede={i18n.t('Would this model have forecast dengue cases over the next two months better than a simple baseline model? Try it on past data from your setup.')} />
                    <Goals items={[
                        i18n.t('Use the modeling package and configuration named in your invitation. Set the forecast horizon to two months and start one evaluation.'),
                        i18n.t('Find the comparison with a baseline. For one metric, note the two model names and the value shown. Did your configured model do better, worse or about the same?'),
                    ]} />
                    <Hint title={i18n.t('Hint for reading the scores')}>
                        <p>{i18n.t('In the evaluation table, look for “Compare with baseline”. When it is on, a positive value means your model did better on that metric, a negative value means it did worse, and zero means a tie.')}</p>
                    </Hint>
                    <Note>{rich(i18n.t('If your job is queued, leave it running. You can inspect the trainer’s Example setup without changing it, or try the <example>saved example</example>. Return to your own setup for Task 3.'), { example: exampleLink() })}</Note>
                </>
            ),
        },
        checkSlide(1, 'evaluate', N_('Check your evaluation'),
            N_('An evaluation shows here once it has finished. The check repeats every 30 seconds while this slide is open.')),
        feedbackSlide(1, N_('How did the comparison go?'), EVALUATION_FEEDBACK),
        {
            title: N_('Decide whether to use the model'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Task 3 · In the Modeling App')} title={i18n.t('Decide whether to use the model')}
                        lede={i18n.t('Look at a past forecast alongside the cases reported in one province. Did the model beat the baseline, and were its past forecasts useful enough for planning extra staff in that province?')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('If you would use it')}>
                            <p>{i18n.t('If it beat the baseline and its past forecasts look useful for that province, create a prediction setup for the configured model you chose. Keep your practice label in the name. Find your new prediction setup and check which model it uses.')}</p>
                        </Card>
                        <Card title={i18n.t('If you would hold off')}>
                            <p>{i18n.t('Do not create a prediction setup. Pick one reason from the baseline comparison or the forecast plot that you would give your team.')}</p>
                        </Card>
                    </Cards>
                    <Hint title={i18n.t('Hint for checking the model')}>
                        <p>{i18n.t('Continue from the evaluation to “Create prediction setup”. Choose a model in the table to see its forecasts. For this exercise you can leave signals and DHIS2 output empty.')}</p>
                    </Hint>
                </>
            ),
        },
        checkSlide(2, 'setup', N_('Check your prediction setup'),
            N_('If you created a prediction setup, check that it uses the model you chose. If you held off, nothing shows here.')),
        feedbackSlide(2, N_('What did you decide?'), SETUP_FEEDBACK),
        {
            title: N_('After the exercise'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('After the exercise')} lede={i18n.t('You can stop here. Leave your training setup in place so you can find it again.')} />
                    <p>{i18n.t('For the 10–15 December exercise, send your task feedback by 15 December. In Session 6 on 17 December we will discuss where people got stuck and what to change in the app.')}</p>
                    <Note>{i18n.t('If you need help with your account or want to show the trainer something in your setup, reply privately to your invitation with your practice label.')}</Note>
                </>
            ),
        },
        {
            title: EXAMPLE,
            part: 3,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Optional · No training account needed')} title={i18n.t(EXAMPLE)}
                        lede={i18n.t('The next slide uses saved results from evaluations on weekly simulated dengue cases. You can read it while the training instance is unavailable or your evaluation is running.')} />
                    <Goals items={[
                        rich(i18n.t('Find the highlighted model and the row named <code>configurable_baseline_model:baseline</code>. Which had a lower CRPS?')),
                        i18n.t('What else would you want to see before using that model to plan staffing in one province?'),
                    ]} />
                    {exampleModel?.crps != null && exampleBaseline?.crps != null && (
                        <Hint title={i18n.t('Check your reading after looking at the table')}>
                            <p>{i18n.t('The highlighted model scored {{model}} and the baseline scored {{baseline}}. CRPS measures how far the forecasts were from the reported cases: lower is better. These scores cover the whole evaluation. Look at past forecasts in your province before deciding whether to use a model there.', {
                                model: exampleModel.crps.toFixed(2), baseline: exampleBaseline.crps.toFixed(2),
                            })}</p>
                        </Hint>
                    )}
                    <Note>{i18n.t('Use the task feedback forms only for steps you tried in the app. You can return to your own evaluation when it is ready.')}</Note>
                </>
            ),
        },
        ...reuseSlides([modelsByCrps], 3),
    ],
};
