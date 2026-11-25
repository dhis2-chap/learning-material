import type { ReactNode } from 'react';
import { Callout, Card, Cards, Discussion, Goals, Heading, LiveJoin, LiveJoinedCount, LivePoll, Note, Points, SectionSlide, Takeaways, TitleSlide, type Presentation, type QuizQuestion } from '@learning-material/deck';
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
const TITLE = 'Models, baseline models and metrics';
const SUMMARY = 'The stages of a model, baseline models, how to read an evaluation, and what a metric adds.';
const SITE = '../../';
/** The hands-on follow-up: the same tools to click through, with questions whose answers are saved. */
const PRACTICE = '../session-1-practice/';

export const PARTS = ['What is a model?', 'Baseline models', 'Metrics'];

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
                <Heading kicker="Check" title={`${kicker}: question ${index + 1} of ${questions.length}`} />
                <LivePoll question={question} figure={figures[question.id]} />
            </>
        ),
    }));

/**
 * Comparing with the baseline, on the made-up district's four baselines. The guide "Reading the metrics together" now
 * shows the same comparison on Chap's own scores, so this session keeps its own copy of the slide.
 */
const againstBaseline: Presentation['slides'][number] = {
    title: 'Better than the baseline?',
    part: 2,
    content: () => (
        <>
            <Heading
                title="A score means nothing without a baseline"
                lede="Chap shows how much better or worse a model scores than a baseline, in percent. Pick the reference."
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
    title = 'Demo: model capacity',
    kicker = 'Demo',
    heading = 'How many past months should the model use?',
    lede = 'Each forecast is made 3 months ahead from the months before. Move the slider and compare the fit on the training years with the forecasts for the year the model never saw.',
    note = 'A small model made for this session, not one of Chap’s',
}: { title?: string; kicker?: string; heading?: string; lede?: string; note?: string } = {}): Presentation['slides'][number] => ({
    title,
    part: 0,
    content: () => (
        <>
            <Heading kicker={kicker} title={heading} lede={lede} />
            <CapacitySlider data={data} />
            <Note>{note}, on the synthetic {data.name}.</Note>
        </>
    ),
});

/**
 * Session 1 of the webinar series, 45 minutes live. The presenter drives the "Demo" slides; participants watch,
 * then try the same tools in the practice presentation.
 */
export const session1: Presentation = {
    slug: 'session-1',
    label: 'Session 1',
    title: TITLE,
    parts: PARTS,
    live: [...ALL_QUESTIONS, ...FEEDBACK_QUESTIONS],
    slides: [
        // Intro ---------------------------------------------------------------------------------------------------
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow="Chap webinar · Session 1" title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: 'How these sessions work',
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="How these sessions work" lede="One short session a week, each building on the last." />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>Every Thursday</strong>, probably 4–5 sessions: 60 minutes, live: about 45 minutes of presentation, then 15 minutes for discussion and questions. Each session builds on the previous.
                            </>,
                            <>
                                <strong>Everything is online</strong>: these slides, and all other material, live on <a href={SITE}>the Chap learning site</a>. You can go back and go through the previous sessions.
                            </>,
                            <>
                                <strong>Practice at home</strong>: each session has a <a href={PRACTICE}>practice set</a>: some interactive tools, a few questions, takes about 30 minutes to do. We recommend everyone to do this "home work" before the next week.
                            </>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'What you will be able to do',
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading kicker="Today" title="By the end of this session you will…" />
                    <Goals
                        step={step}
                        items={[
                            <>Understand the concepts <strong>modeling package</strong>, <strong>configured model</strong> and <strong>trained model</strong>.</>,
                            <>Read and understand Chap’s <strong>evaluation plot</strong>and understand how the plots can be used to do model evaluation.</>,
                            <>Understand <strong>baseline models</strong>, how they forecast, why they are useful and how they can be used when evaluating a model.</>,
                            <>Understand what a <strong>metric</strong> adds to an evaluation plot, and know how to read a metric score <strong>against the baseline</strong>.</>,
                        ]}
                    />
                    <Note>
                        Examples we present come from one made-up district, <strong>{data.name}</strong>, with six years of monthly cases (2020–2025).
                        The pattern is like malaria: a rainy-season peak around May, and a large outbreak in 2024.
                    </Note>
                </>
            ),
        },

        {
            title: 'There will be quizzes!',
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading
                            kicker="Before we start"
                            title="There will be quizzes!"
                            lede="Scan the code now and keep the page open. During the session you answer short questions there."
                        />
                        <Note>Anonymous: no name is saved. On a laptop, open the link we paste in the chat.</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },

        // Part 1 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 1: What is a model?',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title="What is a model?" question="When someone says “the model”, which thing do they mean?" />,
        },
        {
            title: 'One word, several things',
            part: 0,
            steps: 4,
            content: ({ step }) => (
                <>
                    <Heading
                        title="“The model” means different things to different people"
                        lede="The concepts we use in Chap:"
                    />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>Trained model</strong>: what most people picture. It has learned from your historical data, and it is what
                                actually makes the forecast. It is tied to that data: new data, new training.
                            </>,
                            <>
                                <strong>Configured model</strong>: one step back, before training. Every choice is made, for example rainfall and temperature
                                as covariates. This is what gets trained, and what an evaluation score belongs to.
                            </>,
                            <>
                                <strong>Modeling package</strong>: one more step back. The model’s code, with those choices still open. It cannot
                                forecast yet.
                                <p className="muted">Chap’s screens still call this a <em>model template</em>.</p>
                            </>,
                            <>
                                In this webinar series, “model” on its own means a configured model, but we say which stage we mean whenever it matters.
                            </>,
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 4 ? 'reveal-hidden' : undefined} aria-hidden={step < 4 || undefined}>
                        <Callout>
                            <p>
                                <strong>Configuring a model</strong> means choosing its <strong>covariates</strong> (which climate and other variables it
                                uses) and its <strong>hyperparameters</strong> (the settings the package leaves open, such as the penalty in a regression package).
                            </p>
                        </Callout>
                    </div>
                </>
            ),
        },
        {
            title: 'Demo: from package to forecast',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Demo" title="From package to forecast" lede="Pick a package. Watch what each stage adds, and which choices you make yourself." />
                    <ModelStages />
                </>
            ),
        },
        {
            title: 'The steps you do not see',
            part: 0,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title="The steps you do not see" lede="Often you never configure or train anything. The steps happen anyway." />
                    <Points
                        step={step}
                        items={[
                            <>
                                <strong>Configuring can be automatic.</strong> Most packages come with default choices, so you get a configured model
                                without deciding anything. Some packages have only one possible configuration.
                            </>,
                            <>
                                <strong>Training can hide inside predicting.</strong> Some packages train every time they forecast, as one step. You never
                                press “train”, but the model still learned from your data first.
                            </>,
                            <>
                                <strong>So why have modeling packages at all?</strong> The developer cannot know your districts, data and questions. A package is a
                                flexible starting point; the configuration tailors it to your case.
                            </>,
                        ]}
                    />
                </>
            ),
        },
        {
            title: 'How a backtest works',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="How Chap tests a model: the backtest"
                        lede="Pretend it is an earlier date. Hide what came after, forecast it, then compare with what was really reported."
                    />
                    <BacktestTimeline year="2025" />
                    <Note>The model never sees the months it is tested on. Repeating from several starting points shows whether it is good in general, not lucky once.</Note>
                </>
            ),
        },
        {
            title: 'Reading the evaluation plot',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="Reading the evaluation plot"
                        lede="This is the plot Chap shows for every evaluation. Here a simple baseline model, seasonal shift persistence, tested on 2025."
                    />
                    <ChapEvaluationPlot data={data} />
                </>
            ),
        },
        {
            title: 'Good and bad',
            part: 0,
            steps: GALLERY.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Good and bad" lede="Close is not enough, and neither is a wide band. Read the line and the band together." />
                    <BacktestGallery data={data} step={step} chartHeight={300} />
                </>
            ),
        },
        modelCapacity(),
        ...quizSlides(0, 'Part 1', TERMINOLOGY_QUESTIONS, {
            's1-eval-plot-1': <BacktestChart data={data} baseline="seasonal_median" testYear="2025" chartHeight={300} />,
        }),

        // Part 2 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 2: Baseline models',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title="Baseline models" question="What would a sensible person guess, with only past case numbers?" />,
        },
        {
            title: 'Four baseline models',
            part: 1,
            content: () => (
                <>
                    <Heading title="Chap’s four baseline models" lede="Each is a simple rule a person could follow with pen and paper. Each pays attention to something different." />
                    <BaselineRules />
                </>
            ),
        },
        {
            title: 'Demo: how they predict',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Demo" title="How do they actually predict?" lede="Pick a rule and a month. The numbers are the district’s own." />
                    <HowRulesPredict data={data} />
                </>
            ),
        },
        {
            title: 'What makes a baseline',
            part: 1,
            content: () => (
                <>
                    <Heading title="What makes a model a baseline" lede="Common sense, written down. Chap runs them in every evaluation, without being asked." />
                    <Cards>
                        <Card title="What a baseline is">
                            <p>
                                A rule a person could follow with <strong>pen and paper</strong>. It uses only past cases: no rainfall, no
                                temperature. It needs <strong>no configuration</strong>, so it is always there to compare with.
                            </p>
                        </Card>
                        <Card title="What real models add">
                            <p>
                                Climate data such as rainfall and temperature, with their delays. Patterns learned across many districts.
                            </p>
                        </Card>
                        <Card title="Comparison models">
                            <p>
                                Not every model you compare with is a baseline. A <strong>comparison model</strong> can be as advanced as yours.
                                It is just the one you measure against.
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Demo: a baseline still gives a band',
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker="Demo"
                        title="A baseline still has to give a band"
                        lede="Chap wants a band, not one number. Here is how a pen-and-paper rule makes one."
                    />
                    <HowSamplesAreMade data={data} />
                </>
            ),
        },
        {
            title: 'Why compare with a baseline',
            part: 1,
            content: () => (
                <>
                    <Heading title="Why compare with a baseline at all?" lede="A score on its own tells you almost nothing." />
                    <Cards columns={2}>
                        <Card title="Alone, it is hard to judge a model">
                            <p>
                                “Off by 40 cases on average”: is that good? It depends on how hard the district is to forecast. If a simple rule is off by 30, the model may not be worth the extra data, effort and trust.
                            </p>
                        </Card>
                        <Card title="Plots stop working at scale">
                            <p>
                                One district, one year: look at the plot. Fifty districts, three test periods, five models: hundreds of plots, read
                                differently by every reader. That is where metrics come in.
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        ...quizSlides(1, 'Baseline models', BASELINE_QUESTIONS),

        // Part 3 --------------------------------------------------------------------------------------------------
        {
            title: 'Part 3: Metrics',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title="Metrics" question="Why turn a plot into one number?" />,
        },
        {
            title: 'What a metric is',
            part: 2,
            content: () => (
                <>
                    <Heading title="What a metric is" lede="One number that says how the forecasts compared with what really happened." />
                    <Cards columns={2}>
                        <Card title="The definition">
                            <p>
                                Take the forecast samples and the real values for every month and district in the backtest. A metric turns all of
                                that into <strong>one number</strong>, the same way every time.
                            </p>
                        </Card>
                        <Card title="Why we want one">
                            <p>
                                Numbers can be <strong>compared and ranked</strong>. The same metric on the same backtest treats every model
                                alike, and shows how much better one is than another.
                            </p>
                        </Card>
                    </Cards>
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">Deterministic</th><th scope="col">Probabilistic</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">Looks at</th><td>The middle line only</td><td>The whole forecast: line and band</td></tr>
                            <tr><th scope="row">Examples</th><td>MAE, RMSE</td><td>CRPS, coverage</td></tr>
                            <tr><th scope="row">Misses</th><td>Whether the model was honest about how unsure it was</td><td className="ok">Nothing of the forecast</td></tr>
                        </tbody>
                    </table>
                </>
            ),
        },
        {
            title: 'Demo: MAE',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Demo" title="MAE: how far off was the middle line?" lede="One month, one forecast. Drag the real value, then change the band width." />
                    <MetricPlayground metric="mae" />
                </>
            ),
        },
        {
            title: 'Demo: RMSE',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Demo" title="RMSE: big misses count extra" lede="Five ordinary misses and one you set. MAE moves a little, RMSE a lot." />
                    <MissesPlayground />
                </>
            ),
        },
        {
            title: 'Demo: CRPS',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Demo" title="CRPS: how good was the whole forecast?" lede="Now all the predicted values count, not only the middle line. Being sure pays off only when you are right." />
                    <MetricPlayground metric="crps_log1p" />
                </>
            ),
        },
        {
            title: 'Normal scale or log scale',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="The difference between the normal and the log scale"
                        lede="One small and one large district, both 50% too low. Chap scores on the log scale, log(1 + cases)."
                    />
                    <ScaleComparison metric="crps_log1p" />
                    <Note>On the log scale every district counts the same, so scores can be averaged fairly. The score has no unit: read it against the baseline’s score on the same data.</Note>
                </>
            ),
        },
        againstBaseline,
        {
            title: 'How Chap compares',
            part: 2,
            content: () => (
                <>
                    <Heading title="How Chap compares a model with the baseline" lede="One rule for the error scores: how much lower is the model’s score?" />
                    <Cards>
                        <Card title="The number">
                            <p>
                                <strong>1 − model score ÷ baseline score.</strong> Chap calls it the skill ratio. 0.2 means 20% better than the
                                baseline. A negative number means worse.
                            </p>
                        </Card>
                        <Card title="Where it applies">
                            <p>
                                MAE, RMSE, CRPS and the Winkler score: lower is better, so the ratio works. Coverage is different: it has a target
                                (about 80% of real values inside the band), so Chap reports the distance to that target instead.
                            </p>
                        </Card>
                        <Card title="How to read it">
                            <p>
                                Always with the baseline named: “20% better than seasonal shift persistence on 2025”. The same model can win on one
                                year and lose on another.
                            </p>
                        </Card>
                    </Cards>
                </>
            ),
        },
        {
            title: 'Outbreak metrics',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="Outbreak metrics: did it warn in time?"
                        lede="One forecast, 6 months ahead, from March 2024: the start of the outbreak. Compare the baselines."
                    />
                    <OutbreakMetricsDemo data={data} />
                </>
            ),
        },
        {
            title: 'Ranking org units',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="Ranking org units: which districts first?"
                        lede="Six made-up districts. Did the forecast put them in the right order of cases per person, to decide where help goes first?"
                    />
                    <OrgUnitRankingDemo districts={SYNTHETIC_REGION} />
                </>
            ),
        },
        ...quizSlides(2, 'Metrics', METRIC_QUESTIONS),

        // Close ---------------------------------------------------------------------------------------------------
        {
            title: 'Take home',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <Takeaways
                        items={[
                            <>A <strong>modeling package</strong> becomes a <strong>configured model</strong>, then a <strong>trained model</strong>. Some steps happen automatically, or before you get it.</>,
                            <>Read an evaluation plot by the <strong>line and the band together</strong>: close, and honest about how unsure it is.</>,
                            <><strong>Baseline models</strong> are pen-and-paper rules Chap runs every time. They still give a band. A model should beat them.</>,
                            <><strong>Metrics</strong> make many plots comparable. Prefer probabilistic ones such as CRPS, and read them as “better or worse than the baseline”.</>,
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
                    <Heading kicker="Your feedback" title={`Before you go: ${index + 1} of ${FEEDBACK_QUESTIONS.length}`} />
                    <LivePoll question={question} />
                </>
            ),
        })),
        {
            title: 'Discuss and next steps',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Your turn" title="Discuss" />
                    <Discussion
                        items={[
                            'Which of the four baselines is closest to how your team guesses next month today?',
                            'Think of an unusual year in your district. Which baseline would have done best, and why?',
                            'If a new model is only a little better than the best baseline, would you trust it? What else would you want to know?',
                        ]}
                    />
                    <div className="next">
                        <p>
                            <strong>Practise on your own:</strong> the <a href={PRACTICE}>Session 1 practice</a> lets you try these tools and
                            answer a few questions. Your trainer may give you a session code.
                        </p>
                        <p>
                            <strong>Next week:</strong> the full evaluation flow, and what can go wrong.
                        </p>
                    </div>
                </>
            ),
        },
    ],
};

/** Under the name every presentation exports its slides by, so other presentations can take them the same way. */
export const presentation = session1;
