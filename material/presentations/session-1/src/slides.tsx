import type { ReactNode } from 'react';
import { Callout, Card, Cards, Discussion, Goals, Heading, i18n, LiveJoin, LiveJoinedCount, LivePoll, N_, Note, Points, rich, SectionSlide, Takeaways, TitleSlide, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT, SYNTHETIC_REGION } from '@learning-material/data';
import {
    BacktestChart,
    BacktestGallery,
    BacktestTimeline,
    BaselineRules,
    CapacitySlider,
    ChapEvaluationPlot,
    GALLERY,
    HowRulesPredict,
    HowSamplesAreMade,
    MetricPlayground,
    MissesPlayground,
    ModelStages,
    OrgUnitRankingDemo,
    OutbreakMetricsDemo,
    ScaleComparison,
    SkillTable,
} from '@learning-material/teaching';
import { ALL_QUESTIONS, BASELINE_QUESTIONS, FEEDBACK_QUESTIONS, METRIC_QUESTIONS, TERMINOLOGY_QUESTIONS } from './questions';

const data = SYNTHETIC_DISTRICT;
const TITLE = N_('Models, baseline models and metrics');
const SUMMARY = N_('The stages of a model, baseline models, how to read an evaluation, and what a metric adds.');
const SITE = '../../';
/** The hands-on follow-up: the same tools to click through, with questions whose answers are saved. */
const PRACTICE = '../session-1-practice/';

export const PARTS = [N_('What is a model?'), N_('Baseline models'), N_('Metrics')];

const Section = ({ part, title, question }: { part: number; title: string; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={title} question={question} />
);

/** One question per slide, answered on phones through the QR code; the totals update as people answer. */
const quizSlides = (part: number, kicker: string, questions: QuizQuestion[], figures: Record<string, ReactNode> = {}) =>
    questions.map((question, index) => ({
        title: `${kicker}: question ${index + 1}`,
        part,
        live: [question],
        content: () => (
            <>
                <Heading
                    kicker={i18n.t('Check')}
                    title={i18n.t('{{part}}: question {{number}} of {{total}}', { part: i18n.t(kicker), number: index + 1, total: questions.length })}
                />
                <LivePoll question={question} figure={figures[question.id]} />
            </>
        ),
    }));

/**
 * Comparing with the baseline, on the made-up district's four baselines. The guide "Reading the metrics together" now
 * shows the same comparison on Chap's own scores, so this session keeps its own copy of the slide.
 */
const againstBaseline: Presentation['slides'][number] = {
    title: N_('Better than the baseline?'),
    part: 2,
    content: () => (
        <>
            <Heading
                title={i18n.t('A score means nothing without a baseline')}
                lede={i18n.t('Chap shows how much better or worse a model scores than a baseline, in percent. Pick the reference.')}
            />
            <SkillTable data={data} />
        </>
    ),
};

/**
 * The model capacity demo: one slider for how many past months a small model uses, with its fit on the training years
 * next to its forecasts for a year it never saw. Later sessions show the same slide again under their own heading
 * (Session 2's recap of overfitting), so the demo and its data exist once.
 */
export const modelCapacity = ({
    title = N_('Demo: model capacity'),
    kicker = N_('Demo'),
    heading = N_('How many past months should the model use?'),
    lede = N_('Each forecast is made 3 months ahead from the months before. Move the slider and compare the fit on the training years with the forecasts for the year the model never saw.'),
    note = N_('A small model made for this session, not one of Chap’s'),
}: { title?: string; kicker?: string; heading?: string; lede?: string; note?: string } = {}): Presentation['slides'][number] => ({
    title,
    part: 0,
    content: () => (
        <>
            <Heading kicker={i18n.t(kicker)} title={i18n.t(heading)} lede={i18n.t(lede)} />
            <CapacitySlider data={data} />
            <Note>{i18n.t('{{note}}, on the synthetic {{district}}.', { note: i18n.t(note), district: data.name })}</Note>
        </>
    ),
});

/**
 * Session 1 of the webinar series, 45 minutes live. The presenter drives the "Demo" slides; participants watch,
 * then try the same tools in the practice presentation.
 */
export const session1: Presentation = {
    slug: 'session-1',
    label: N_('Session 1'),
    title: TITLE,
    parts: PARTS,
    live: [...ALL_QUESTIONS, ...FEEDBACK_QUESTIONS],
    slides: [
        // Intro ---------------------------------------------------------------------------------------------------
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide eyebrow={i18n.t('Chap webinar · Session 1')} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />
            ),
        },
        {
            title: N_('How these sessions work'),
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('How these sessions work')} lede={i18n.t('One short session a week, each building on the last.')} />
                    <Points
                        step={step}
                        items={[
                            rich(
                                i18n.t(
                                    '<strong>Every Thursday</strong>, probably 4–5 sessions: 60 minutes, live: about 45 minutes of presentation, then 15 minutes for discussion and questions. Each session builds on the previous.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Everything is online</strong>: these slides, and all other material, live on <link>the Chap learning site</link>. You can go back and go through the previous sessions.',
                                ),
                                { link: <a href={SITE} /> },
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Practice at home</strong>: each session has a <link>practice set</link>: some interactive tools, a few questions, takes about 30 minutes to do. We recommend everyone to do this "home work" before the next week.',
                                ),
                                { link: <a href={PRACTICE} /> },
                            ),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('What you will be able to do'),
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Today')} title={i18n.t('By the end of this session you will…')} />
                    <Goals
                        step={step}
                        items={[
                            rich(i18n.t('Understand the concepts <strong>modeling package</strong>, <strong>configured model</strong> and <strong>trained model</strong>.')),
                            rich(i18n.t('Read and understand Chap’s <strong>evaluation plot</strong>and understand how the plots can be used to do model evaluation.')),
                            rich(i18n.t('Understand <strong>baseline models</strong>, how they forecast, why they are useful and how they can be used when evaluating a model.')),
                            rich(
                                i18n.t(
                                    'Understand what a <strong>metric</strong> adds to an evaluation plot, and know how to read a metric score <strong>against the baseline</strong>.',
                                ),
                            ),
                        ]}
                    />
                    <Note>
                        {rich(
                            i18n.t(
                                'Examples we present come from one made-up district, <strong>{{district}}</strong>, with six years of monthly cases (2020–2025). The pattern is like malaria: a rainy-season peak around May, and a large outbreak in 2024.',
                                { district: data.name },
                            ),
                        )}
                    </Note>
                </>
            ),
        },

        {
            title: N_('There will be quizzes!'),
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading
                            kicker={i18n.t('Before we start')}
                            title={i18n.t('There will be quizzes!')}
                            lede={i18n.t('Scan the code now and keep the page open. During the session you answer short questions there.')}
                        />
                        <Note>{i18n.t('Anonymous: no name is saved. On a laptop, open the link we paste in the chat.')}</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },

        // Part 1 --------------------------------------------------------------------------------------------------
        {
            title: N_('Part 1: What is a model?'),
            kind: 'section',
            part: 0,
            content: () => (
                <Section part={0} title={i18n.t('What is a model?')} question={i18n.t('When someone says “the model”, which thing do they mean?')} />
            ),
        },
        {
            title: N_('One word, several things'),
            part: 0,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('“The model” means different things to different people')}
                        lede={i18n.t('The concepts we use in Chap:')}
                    />
                    <Points
                        step={step}
                        items={[
                            rich(
                                i18n.t(
                                    '<strong>Trained model</strong>: what most people picture. It has learned from your historical data, and it is what actually makes the forecast. It is tied to that data: new data, new training.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Configured model</strong>: one step back, before training. Every choice is made, for example rainfall and temperature as covariates. This is what gets trained, and what an evaluation score belongs to.',
                                ),
                            ),
                            <>
                                {rich(
                                    i18n.t(
                                        '<strong>Modeling package</strong>: one more step back. The model’s code, with those choices still open. It cannot forecast yet.',
                                    ),
                                )}
                                <p className="muted">{rich(i18n.t('Chap’s screens still call this a <em>model template</em>.'))}</p>
                            </>,
                            <>
                                {i18n.t(
                                    'In this webinar series, “model” on its own means a configured model, but we say which stage we mean whenever it matters.',
                                )}
                            </>,
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 4 ? 'reveal-hidden' : undefined} aria-hidden={step < 4 || undefined}>
                        <Callout>
                            <p>
                                {rich(
                                    i18n.t(
                                        '<strong>Configuring a model</strong> means choosing its <strong>covariates</strong> (which climate and other variables it uses) and its <strong>hyperparameters</strong> (the settings the package leaves open, such as the penalty in a regression package).',
                                    ),
                                )}
                            </p>
                        </Callout>
                    </div>
                </>
            ),
        },
        {
            title: N_('Demo: from package to forecast'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('From package to forecast')}
                        lede={i18n.t('Pick a package. Watch what each stage adds, and which choices you make yourself.')}
                    />
                    <ModelStages />
                </>
            ),
        },
        {
            title: N_('The steps you do not see'),
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('The steps you do not see')} lede={i18n.t('Often you never configure or train anything. The steps happen anyway.')} />
                    <Points
                        step={step}
                        items={[
                            rich(
                                i18n.t(
                                    '<strong>Configuring can be automatic.</strong> Most packages come with default choices, so you get a configured model without deciding anything. Some packages have only one possible configuration.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>Training can hide inside predicting.</strong> Some packages train every time they forecast, as one step. You never press “train”, but the model still learned from your data first.',
                                ),
                            ),
                            rich(
                                i18n.t(
                                    '<strong>So why have modeling packages at all?</strong> The developer cannot know your districts, data and questions. A package is a flexible starting point; the configuration tailors it to your case.',
                                ),
                            ),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('How a backtest works'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('How Chap tests a model: the backtest')}
                        lede={i18n.t('Pretend it is an earlier date. Hide what came after, forecast it, then compare with what was really reported.')}
                    />
                    <BacktestTimeline year="2025" />
                    <Note>
                        {i18n.t(
                            'The model never sees the months it is tested on. Repeating from several starting points shows whether it is good in general, not lucky once.',
                        )}
                    </Note>
                </>
            ),
        },
        {
            title: N_('Reading the evaluation plot'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Reading the evaluation plot')}
                        lede={i18n.t('This is the plot Chap shows for every evaluation. Here a simple baseline model, seasonal shift persistence, tested on 2025.')}
                    />
                    <ChapEvaluationPlot data={data} />
                </>
            ),
        },
        {
            title: N_('Good and bad'),
            part: 0,
            steps: GALLERY.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Good and bad')} lede={i18n.t('Close is not enough, and neither is a wide band. Read the line and the band together.')} />
                    <BacktestGallery data={data} step={step} chartHeight={300} />
                </>
            ),
        },
        modelCapacity(),
        ...quizSlides(0, N_('Part 1'), TERMINOLOGY_QUESTIONS, {
            's1-eval-plot-1': <BacktestChart data={data} baseline="seasonal_median" testYear="2025" chartHeight={300} />,
        }),

        // Part 2 --------------------------------------------------------------------------------------------------
        {
            title: N_('Part 2: Baseline models'),
            kind: 'section',
            part: 1,
            content: () => (
                <Section part={1} title={i18n.t('Baseline models')} question={i18n.t('What would a sensible person guess, with only past case numbers?')} />
            ),
        },
        {
            title: N_('Four baseline models'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Chap’s four baseline models')}
                        lede={i18n.t('Each is a simple rule a person could follow with pen and paper. Each pays attention to something different.')}
                    />
                    <BaselineRules />
                </>
            ),
        },
        {
            title: N_('Demo: how they predict'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('How do they actually predict?')}
                        lede={i18n.t('Pick a rule and a month. The numbers are the district’s own.')}
                    />
                    <HowRulesPredict data={data} />
                </>
            ),
        },
        {
            title: N_('What makes a baseline'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('What makes a model a baseline')}
                        lede={i18n.t('Common sense, written down. Chap runs them in every evaluation, without being asked.')}
                    />
                    <Cards>
                        <Card title={i18n.t('What a baseline is')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        'A rule a person could follow with <strong>pen and paper</strong>. It uses only past cases: no rainfall, no temperature. It needs <strong>no configuration</strong>, so it is always there to compare with.',
                                    ),
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('What real models add')}>
                            <p>{i18n.t('Climate data such as rainfall and temperature, with their delays. Patterns learned across many districts.')}</p>
                        </Card>
                        <Card title={i18n.t('Comparison models')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        'Not every model you compare with is a baseline. A <strong>comparison model</strong> can be as advanced as yours. It is just the one you measure against.',
                                    ),
                                )}
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Demo: a baseline still gives a band'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('A baseline still has to give a band')}
                        lede={i18n.t('Chap wants a band, not one number. Here is how a pen-and-paper rule makes one.')}
                    />
                    <HowSamplesAreMade data={data} />
                </>
            ),
        },
        {
            title: N_('Why compare with a baseline'),
            part: 1,
            content: () => (
                <>
                    <Heading title={i18n.t('Why compare with a baseline at all?')} lede={i18n.t('A score on its own tells you almost nothing.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('Alone, it is hard to judge a model')}>
                            <p>
                                {i18n.t(
                                    '“Off by 40 cases on average”: is that good? It depends on how hard the district is to forecast. If a simple rule is off by 30, the model may not be worth the extra data, effort and trust.',
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Plots stop working at scale')}>
                            <p>
                                {i18n.t(
                                    'One district, one year: look at the plot. Fifty districts, three test periods, five models: hundreds of plots, read differently by every reader. That is where metrics come in.',
                                )}
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        ...quizSlides(1, N_('Baseline models'), BASELINE_QUESTIONS),

        // Part 3 --------------------------------------------------------------------------------------------------
        {
            title: N_('Part 3: Metrics'),
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title={i18n.t('Metrics')} question={i18n.t('Why turn a plot into one number?')} />,
        },
        {
            title: N_('What a metric is'),
            part: 2,
            content: () => (
                <>
                    <Heading title={i18n.t('What a metric is')} lede={i18n.t('One number that says how the forecasts compared with what really happened.')} />
                    <Cards columns={2}>
                        <Card title={i18n.t('The definition')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        'Take the forecast samples and the real values for every month and district in the backtest. A metric turns all of that into <strong>one number</strong>, the same way every time.',
                                    ),
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Why we want one')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        'Numbers can be <strong>compared and ranked</strong>. The same metric on the same backtest treats every model alike, and shows how much better one is than another.',
                                    ),
                                )}
                            </p>
                        </Card>
                    </Cards>
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">{i18n.t('Deterministic')}</th><th scope="col">{i18n.t('Probabilistic')}</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">{i18n.t('Looks at')}</th><td>{i18n.t('The middle line only')}</td><td>{i18n.t('The whole forecast: line and band')}</td></tr>
                            <tr><th scope="row">{i18n.t('Examples')}</th><td>{'MAE, RMSE'}</td><td>{i18n.t('CRPS, coverage')}</td></tr>
                            <tr><th scope="row">{i18n.t('Misses')}</th><td>{i18n.t('Whether the model was honest about how unsure it was')}</td><td className="ok">{i18n.t('Nothing of the forecast')}</td></tr>
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: N_('Demo: MAE'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('MAE: how far off was the middle line?')}
                        lede={i18n.t('One month, one forecast. Drag the real value, then change the band width.')}
                    />
                    <MetricPlayground metric="mae" />
                </>
            ),
        },
        {
            title: N_('Demo: RMSE'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('RMSE: big misses count extra')}
                        lede={i18n.t('Five ordinary misses and one you set. MAE moves a little, RMSE a lot.')}
                    />
                    <MissesPlayground />
                </>
            ),
        },
        {
            title: N_('Demo: CRPS'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('CRPS: how good was the whole forecast?')}
                        lede={i18n.t('Now all the predicted values count, not only the middle line. Being sure pays off only when you are right.')}
                    />
                    <MetricPlayground metric="crps_log1p" />
                </>
            ),
        },
        {
            title: N_('Normal scale or log scale'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('The difference between the normal and the log scale')}
                        lede={i18n.t('One small and one large district, both 50% too low. Chap scores on the log scale, log(1 + cases).')}
                    />
                    <ScaleComparison metric="crps_log1p" />
                    <Note>
                        {i18n.t(
                            'On the log scale every district counts the same, so scores can be averaged fairly. The score has no unit: read it against the baseline’s score on the same data.',
                        )}
                    </Note>
                </>
            ),
        },
        againstBaseline,
        {
            title: N_('How Chap compares'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('How Chap compares a model with the baseline')}
                        lede={i18n.t('One rule for the error scores: how much lower is the model’s score?')}
                    />
                    <Cards>
                        <Card title={i18n.t('The number')}>
                            <p>
                                {rich(
                                    i18n.t(
                                        '<strong>1 − model score ÷ baseline score.</strong> Chap calls it the skill ratio. 0.2 means 20% better than the baseline. A negative number means worse.',
                                    ),
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('Where it applies')}>
                            <p>
                                {i18n.t(
                                    'MAE, RMSE, CRPS and the Winkler score: lower is better, so the ratio works. Coverage is different: it has a target (about 80% of real values inside the band), so Chap reports the distance to that target instead.',
                                )}
                            </p>
                        </Card>
                        <Card title={i18n.t('How to read it')}>
                            <p>
                                {i18n.t(
                                    'Always with the baseline named: “20% better than seasonal shift persistence on 2025”. The same model can win on one year and lose on another.',
                                )}
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: N_('Outbreak metrics'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Outbreak metrics: did it warn in time?')}
                        lede={i18n.t('One forecast, 6 months ahead, from March 2024: the start of the outbreak. Compare the baselines.')}
                    />
                    <OutbreakMetricsDemo data={data} />
                </>
            ),
        },
        {
            title: N_('Ranking org units'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Ranking org units: which districts first?')}
                        lede={i18n.t(
                            'Six made-up districts. Did the forecast put them in the right order of cases per person, to decide where help goes first?',
                        )}
                    />
                    <OrgUnitRankingDemo districts={SYNTHETIC_REGION} />
                </>
            ),
        },
        ...quizSlides(2, N_('Metrics'), METRIC_QUESTIONS),

        // Close ---------------------------------------------------------------------------------------------------
        {
            title: N_('Take home'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            rich(
                                i18n.t(
                                    'A <strong>modeling package</strong> becomes a <strong>configured model</strong>, then a <strong>trained model</strong>. Some steps happen automatically, or before you get it.',
                                ),
                            ),
                            rich(i18n.t('Read an evaluation plot by the <strong>line and the band together</strong>: close, and honest about how unsure it is.')),
                            rich(i18n.t('<strong>Baseline models</strong> are pen-and-paper rules Chap runs every time. They still give a band. A model should beat them.')),
                            rich(
                                i18n.t(
                                    '<strong>Metrics</strong> make many plots comparable. Prefer probabilistic ones such as CRPS, and read them as “better or worse than the baseline”.',
                                ),
                            ),
                        ]}
                    />
                </>
            ),
        },
        ...FEEDBACK_QUESTIONS.map((question, index) => ({
            title: `Your feedback ${index + 1}`,
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Your feedback')}
                        title={i18n.t('Before you go: {{number}} of {{total}}', { number: index + 1, total: FEEDBACK_QUESTIONS.length })}
                    />
                    <LivePoll question={question} />
                </>
            ),
        })),
        {
            title: N_('Discuss and next steps'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your turn')} title={i18n.t('Discuss')} />
                    <Discussion
                        items={[
                            i18n.t('Which of the four baselines is closest to how your team guesses next month today?'),
                            i18n.t('Think of an unusual year in your district. Which baseline would have done best, and why?'),
                            i18n.t('If a new model is only a little better than the best baseline, would you trust it? What else would you want to know?'),
                        ]}
                    />
                    <div className="next">
                        <p>
                            {rich(
                                i18n.t(
                                    '<strong>Practise on your own:</strong> the <link>Session 1 practice</link> lets you try these tools and answer a few questions. Your trainer may give you a session code.',
                                ),
                                { link: <a href={PRACTICE} /> },
                            )}
                        </p>
                        <p>{rich(i18n.t('<strong>Next week:</strong> the full evaluation flow, and what can go wrong.'))}</p>
                    </div>
                </>
            ),
        },
    ],
};

/** Under the name every presentation exports its slides by, so other presentations can take them the same way. */
export const presentation = session1;
