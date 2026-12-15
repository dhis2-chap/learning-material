import { Heading, i18n, MyAnswersSummary, N_, Note, OpenQuestion, Quiz, rich, SectionSlide, SessionCode, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BacktestGallery, HowRulesPredict, HowSamplesAreMade, MetricPlayground, ModelStages, N_SAMPLES } from '@learning-material/teaching';
import { ALL_QUESTIONS, OPEN_QUESTION, QUESTIONS } from './questions';

const data = SYNTHETIC_DISTRICT;
/** The same three parts as Session 1, with the same tools to click through. */
export const PARTS = [N_('What is a model?'), N_('Baseline models'), N_('Metrics')];
const TITLE = N_('Practice after the session');
const LABEL = N_('Session 1 · Practice');

const Section = ({ part, title, question }: { part: number; title: string; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={title} question={question} />
);

const questionSlide = (part: number, title: string, question: QuizQuestion) => ({
    title,
    part,
    content: () => (
        <>
            <Heading kicker={i18n.t('Question')} title={i18n.t(title)} />
            <Quiz {...question} />
        </>
    ),
});

/**
 * The self-paced follow-up to Session 1: the deck's demos to try alone, with a question after each. Answers are
 * saved under the question ids when a session code is set.
 */
export const presentation: Presentation = {
    slug: 'session-1-practice',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">{i18n.t(LABEL)}</p>
                    <h1>{i18n.t(TITLE)}</h1>
                    <p className="title-lede">{i18n.t('The demos from Session 1, for you to try alone, with a question after each. About 20 minutes.')}</p>
                    <ol className="title-parts">
                        {PARTS.map((part, index) => (
                            <li key={part}><span>{index + 1}</span>{i18n.t(part)}</li>
                        ))}
                    </ol>
                </div>
            ),
        },
        {
            title: N_('Before you start'),
            content: () => (
                <>
                    <Heading kicker={i18n.t('Before you start')} title={i18n.t('Your answers help us teach better')} />
                    <div className="cards cards-2">
                        <div className="card">
                            <h3>{i18n.t('What we save')}</h3>
                            <p>
                                {i18n.t(
                                    'Each answer you pick, including wrong ones, and what you write in the last question. Nothing about you: no name, no email. Your browser gets a random number, so we can tell answers apart.',
                                )}
                            </p>
                        </div>
                        <div className="card">
                            <h3>{i18n.t('Why')}</h3>
                            <p>
                                {i18n.t(
                                    'To see which ideas are hard to grasp, so we can explain them better next time. Wrong answers are the most useful to us. Do not look up the answers first.',
                                )}
                            </p>
                        </div>
                    </div>
                    <SessionCode />
                    <p className="note">
                        {rich(
                            i18n.t(
                                'Every number comes from one made-up district, <strong>{{district}}</strong>, with six years of monthly cases. Do not write names or private details in your answers.',
                                { district: data.name },
                            ),
                        )}
                    </p>
                </>
            ),
        },

        // Part 1: what is a model? ------------------------------------------------------------------------------
        {
            title: N_('Part 1: What is a model?'),
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title={i18n.t('What is a model?')} question={i18n.t('A modeling package becomes a configured model, then a trained model. Which is which?')} />,
        },
        {
            title: N_('Try it: from package to forecast'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('From package to forecast')}
                        lede={i18n.t('Pick each package in turn. On the regression package, change the covariates and the penalty, and watch the configured model’s name follow.')}
                    />
                    <ModelStages />
                </>
            ),
        },
        questionSlide(0, N_('Package or configured?'), QUESTIONS.packageOrConfigured),
        questionSlide(0, N_('How many configured models?'), QUESTIONS.howManyConfigured),
        questionSlide(0, N_('Trained without pressing train'), QUESTIONS.trainedInsidePredict),

        {
            title: N_('Try it: good and bad forecasts'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('Good and bad forecasts in a backtest')}
                        lede={i18n.t('Each panel is a forecast tested on months the model never saw. Read the line and the band together: close, and honest about how unsure it is.')}
                    />
                    <BacktestGallery data={data} chartHeight={300} />
                </>
            ),
        },
        questionSlide(0, N_('What can the model see?'), QUESTIONS.whatModelSees),
        questionSlide(0, N_('A narrow band'), QUESTIONS.narrowBand),

        // Part 2: baseline models -------------------------------------------------------------------------------
        {
            title: N_('Part 2: Baseline models'),
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title={i18n.t('Baseline models')} question={i18n.t('What would a sensible person guess, with only past case numbers?')} />,
        },
        {
            title: N_('Try it: how the four rules predict'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('How do the four baselines predict?')}
                        lede={i18n.t('Pick a rule and a month. Which rules start from the latest month, and which look only at earlier years? The numbers are the district’s own.')}
                    />
                    <HowRulesPredict data={data} />
                </>
            ),
        },
        questionSlide(1, N_('Which baselines follow the latest month?'), QUESTIONS.followsLatestMonth),
        questionSlide(1, N_('A flat line at the usual level'), QUESTIONS.flatAtUsualLevel),
        {
            title: N_('Try it: a baseline still gives a band'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('A baseline still has to give a band')}
                        lede={i18n.t('Chap wants a band, not one number. Step through how seasonal shift persistence turns the last month into {{samples}} samples.', { samples: N_SAMPLES })}
                    />
                    <HowSamplesAreMade data={data} />
                </>
            ),
        },
        questionSlide(1, N_('Why a band?'), QUESTIONS.baselineBand),
        questionSlide(1, N_('Baseline or comparison model?'), QUESTIONS.comparisonModel),
        // Part 3: metrics ---------------------------------------------------------------------------------------
        {
            title: N_('Part 3: Metrics'),
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title={i18n.t('Metrics')} question={i18n.t('One number for how the forecasts compared with what really happened.')} />,
        },
        {
            title: N_('Try it: MAE'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('MAE: how far off was the middle line?')}
                        lede={i18n.t('One month, one forecast. Drag the real value, then change the band width. Does the band change MAE?')}
                    />
                    <MetricPlayground metric="mae" />
                </>
            ),
        },
        questionSlide(2, N_('Why metrics at all?'), QUESTIONS.whyMetrics),
        {
            title: N_('Try it: CRPS'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Try it')}
                        title={i18n.t('CRPS: how good was the whole forecast?')}
                        lede={i18n.t('Now all the predicted values count, not only the middle line. Make the band narrow with the real value far away, then wide. Being sure pays off only when you are right.')}
                    />
                    <MetricPlayground metric="crps_log1p" />
                    <Note>{i18n.t('Chap computes CRPS on log(1 + cases), so a large district does not drown out a small one. The score has no unit: read it against the baseline’s score.')}</Note>
                </>
            ),
        },
        questionSlide(2, N_('Which metric sees the band?'), QUESTIONS.bandMetric),
        questionSlide(2, N_('Reading the skill ratio'), QUESTIONS.skillRatio),

        // Close -------------------------------------------------------------------------------------------------
        {
            title: N_('What was unclear?'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Last question')} title={i18n.t('Tell us what was hard')} />
                    <OpenQuestion
                        id={OPEN_QUESTION.id}
                        question={OPEN_QUESTION.question}
                        help={N_('Optional. A word or a sentence is enough. Do not write names or private details.')}
                    />
                </>
            ),
        },
        {
            title: N_('Your answers'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Done')} title={i18n.t('Your answers')} lede={i18n.t('Thank you. Here is how you did, with the explanation for each question.')} />
                    <MyAnswersSummary questions={ALL_QUESTIONS} />
                </>
            ),
        },
    ],
};
