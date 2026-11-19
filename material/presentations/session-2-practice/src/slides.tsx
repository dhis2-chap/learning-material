import './practice.css';
import type { ReactNode } from 'react';
import { Heading, MyAnswersSummary, OpenQuestion, Quiz, SectionSlide, SessionCode, takeSlides, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { skillRatio, targetDistance } from '@learning-material/session-2/compare';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { chap, type Variant } from './chap-data';
import { EvaluationPlot, PlotLegend } from './EvaluationPlot';
import { weekNumber, type PlotData } from './plots';
import { ALL_QUESTIONS, OPEN_QUESTION, QUESTIONS } from './questions';

// The self-paced follow-up to Session 2: slides from the session to look at again, each with a question or two on the
// slide after it, and a part of its own on reading evaluation plots, with forecasts saved from Chap (chap-data.ts).
// Answers are saved under the question ids when a session code is set.

const TITLE = 'Practice after Session 2';
const LABEL = 'Session 2 · Practice';
export const PARTS = ['Warm-up', 'Reading evaluation plots', 'Comparing with the baseline model', 'Overfitting', 'Trying many models'];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: `Part ${part + 1}: ${PARTS[part]}`,
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={PARTS[part]} question={question} />,
});

/** A question about the slide before it. `task` says what to try on that slide first. */
const questionSlide = (part: number, title: string, question: QuizQuestion, task?: ReactNode): Slide => ({
    title,
    part,
    content: () => (
        <>
            <Heading kicker="Question" title={title} />
            {task && <p className="practice-task">{task}</p>}
            <Quiz {...question} />
        </>
    ),
});

/** A question next to the figure it is about; `stacked` puts it below a figure that needs the full width. */
const figureSlide = (part: number, title: string, lede: string, figure: () => ReactNode, question: QuizQuestion, stacked = false): Slide => ({
    title,
    part,
    content: () => (
        <>
            <Heading kicker="Question" title={title} lede={lede} />
            <div className={stacked ? `practice-ask practice-ask-stacked practice-options-${question.options.length}` : 'practice-ask'}>
                <div>{figure()}</div>
                <Quiz {...question} />
            </div>
        </>
    ),
});

// --- The plots, as saved from Chap --------------------------------------------------------------------------------

const { practicePlots, models } = chap.data;
const variant = (name: Variant): PlotData => {
    const found = practicePlots.variants.find(plot => plot.model.endsWith(`:${name}`));
    if (!found) throw new Error(`The saved Chap data has no plot of the ${name} configured model`);
    return found;
};
const scoresOf = (model: string) => {
    const found = models.find(item => item.model === model);
    if (!found || found.crps === null || found.mae === null || found.coverage_10_90 === null) throw new Error(`The saved Chap data has no scores for ${model}`);
    return { crps: found.crps, mae: found.mae, coverage: found.coverage_10_90 };
};
const FIRST_WEEK = weekNumber(practicePlots.splitPeriod);
const WEEKS_AHEAD = practicePlots.provinces[0].weeks.length;
/** The target of Chap's coverage_10_90. */
const COVERAGE_TARGET = 0.8;
const one = (value: number) => value.toFixed(1);
const percent = (share: number, digits = 0) => `${(share * 100).toFixed(digits)}%`;
const SIMULATED = 'The cases are simulated.';

const Figure = ({ title, plot, label, width, height, max }: { title?: string; plot: PlotData; label: string; width: number; height: number; max?: number }) => (
    <figure className="practice-figure">
        {title && <h3>{title}</h3>}
        <EvaluationPlot plot={plot} width={width} height={height} max={max} label={label} />
    </figure>
);

/** Seasonal shift persistence as it is, with its band twice as wide and half as wide: forecasts 1, 2 and 3. */
const BANDS: { name: string; variant: Variant }[] = [
    { name: 'Forecast 1', variant: 'baseline' },
    { name: 'Forecast 2', variant: 'wide' },
    { name: 'Forecast 3', variant: 'narrow' },
];
/** The three share a y axis, so the bands can be compared. The widest band goes above it in a few weeks. */
const BANDS_MAX = 100;
const BANDS_LEDE = `Made on Chap for one province, ${WEEKS_AHEAD} weeks ahead from week ${FIRST_WEEK}. ${SIMULATED}`;

const BandsFigure = () => {
    const widest = Math.max(...variant('wide').weeks.map(week => week[5]));
    return (
        <>
            <PlotLegend />
            <div className="practice-plots practice-plots-3">
                {BANDS.map(item => (
                    <Figure key={item.name} title={item.name} plot={variant(item.variant)} width={400} height={195} max={BANDS_MAX}
                        label={`${item.name}: the 80% and 50% bands, the median and the cases reported, ${WEEKS_AHEAD} weeks`} />
                ))}
            </div>
            {widest > BANDS_MAX && (
                <p className="practice-caption">The band of forecast 2 goes above the top of the plot in some weeks, up to {Math.round(widest)} cases.</p>
            )}
        </>
    );
};

/** The scores of the three over the whole backtest, in another order than the forecasts. */
const ROWS: { name: string; variant: Variant }[] = [
    { name: 'Row A', variant: 'narrow' },
    { name: 'Row B', variant: 'wide' },
    { name: 'Row C', variant: 'baseline' },
];
const SCORES_LEDE = `Each forecast came from its own configured model. Their scores over the whole backtest: ${practicePlots.backtest.orgUnits} provinces, ${practicePlots.backtest.splits} splits.`;

const BandScores = () => (
    <>
        <table className="practice-table">
            <thead>
                <tr>
                    <th />
                    <th className="practice-num">CRPS</th>
                    <th className="practice-num">MAE</th>
                    <th className="practice-num">Coverage 10-90</th>
                </tr>
            </thead>
            <tbody>
                {ROWS.map(row => {
                    const scores = scoresOf(variant(row.variant).model);
                    return (
                        <tr key={row.name}>
                            <th>{row.name}</th>
                            <td className="practice-num">{one(scores.crps)}</td>
                            <td className="practice-num">{one(scores.mae)}</td>
                            <td className="practice-num">{percent(scores.coverage, 1)}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
        <p className="practice-caption">CRPS and MAE: lower is better. Coverage 10-90: how often what was reported is inside the 80% band; the target is {percent(COVERAGE_TARGET)}. {SIMULATED}</p>
    </>
);

const SinglePlot = ({ name, label, bands = true }: { name: Variant; label: string; bands?: boolean }) => (
    <>
        <PlotLegend bands={bands} />
        <Figure plot={variant(name)} width={620} height={330} label={label} />
        <p className="practice-caption">Made on Chap for one province, {WEEKS_AHEAD} weeks ahead from week {FIRST_WEEK}. {SIMULATED}</p>
    </>
);

/** The setup's own model in three provinces, with its scores for the whole backtest against the baseline model's. */
const PROVINCE_MODEL = practicePlots.provinces[0].model;

const ProvinceScores = () => {
    const model = scoresOf(PROVINCE_MODEL);
    const baseline = scoresOf(variant('baseline').model);
    const points = (share: number) => (Math.abs(share) * 100).toFixed(1);
    const closer = targetDistance(model.coverage, baseline.coverage, COVERAGE_TARGET);
    const better = (share: number) => `${percent(Math.abs(share))} ${share >= 0 ? 'better' : 'worse'}`;
    return (
        <div>
            <table className="practice-table">
                <thead>
                    <tr>
                        <th />
                        <th className="practice-num">The model</th>
                        <th className="practice-num">Baseline model</th>
                        <th>Compared</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <th>CRPS</th>
                        <td className="practice-num">{one(model.crps)}</td>
                        <td className="practice-num">{one(baseline.crps)}</td>
                        <td className="practice-better">{better(skillRatio(model.crps, baseline.crps))}</td>
                    </tr>
                    <tr>
                        <th>MAE</th>
                        <td className="practice-num">{one(model.mae)}</td>
                        <td className="practice-num">{one(baseline.mae)}</td>
                        <td className="practice-better">{better(skillRatio(model.mae, baseline.mae))}</td>
                    </tr>
                    <tr>
                        <th>Coverage 10-90</th>
                        <td className="practice-num">{percent(model.coverage, 1)}</td>
                        <td className="practice-num">{percent(baseline.coverage, 1)}</td>
                        <td className="practice-better">{points(closer)} points {closer >= 0 ? 'closer to' : 'further from'} {percent(COVERAGE_TARGET)}</td>
                    </tr>
                </tbody>
            </table>
            <p className="practice-caption">
                The configured model <code>{PROVINCE_MODEL}</code>, {WEEKS_AHEAD} weeks ahead from week {FIRST_WEEK}. {SIMULATED} The scores cover all{' '}
                {practicePlots.backtest.orgUnits} provinces and all {practicePlots.backtest.splits} splits (the weeks the backtest forecasts from); the plots are three of the
                provinces at one split, picked to show three different plots. Each plot has its own scale.
            </p>
        </div>
    );
};

const provincesSlide = (title: string, question: QuizQuestion): Slide => ({
    title,
    part: 1,
    content: () => (
        <>
            <Heading kicker="Question" title={title} />
            <PlotLegend />
            <div className="practice-plots practice-plots-3">
                {practicePlots.provinces.map((plot, index) => {
                    const name = `Province ${'ABC'[index]}`;
                    return <Figure key={plot.orgUnit} title={name} plot={plot} width={400} height={175} label={`${name}: the 80% and 50% bands, the median and the cases reported, ${WEEKS_AHEAD} weeks`} />;
                })}
            </div>
            <div className="practice-ask practice-ask-below">
                <ProvinceScores />
                <Quiz {...question} />
            </div>
        </>
    ),
});

/**
 * Session 2's CRPS slide, found by the start of its title: the rest of the title is being reworded. takeSlides still
 * fails with the list of titles if the slide is gone.
 */
const CRPS_SLIDE = session2.slides.find(slide => slide.title.startsWith('CRPS:'))?.title ?? 'CRPS';

export const presentation: Presentation = {
    slug: 'session-2-practice',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">{LABEL}</p>
                    <h1>{TITLE}</h1>
                    <p className="title-lede">Slides from Session 2 to look at again on your own, with a question or two about each. About 40 minutes.</p>
                    <ol className="title-parts">
                        {PARTS.map((part, index) => (
                            <li key={part}><span>{index + 1}</span>{part}</li>
                        ))}
                    </ol>
                </div>
            ),
        },
        {
            title: 'Before you start',
            content: () => (
                <>
                    <Heading kicker="Before you start" title="Your answers help us teach better" />
                    <div className="cards cards-2">
                        <div className="card">
                            <h3>What we save</h3>
                            <p>
                                Each answer you pick, including wrong ones, and what you write in the last question. Nothing about you: no name,
                                no email. Your browser gets a random number, so we can tell answers apart.
                            </p>
                        </div>
                        <div className="card">
                            <h3>How it works</h3>
                            <p>
                                First a slide from the session, then a question about it. Many slides are built up in steps: press the right
                                arrow until the slide is complete, and try its sliders and buttons. Go back to the slide as often as you like.
                            </p>
                        </div>
                    </div>
                    <SessionCode />
                    <p className="note">
                        Wrong answers are the most useful to us: they show what we should explain better. Do not write names or private
                        details in your answers.
                    </p>
                </>
            ),
        },

        // Part 1: warm-up, two slides from the recap ------------------------------------------------------------------
        section(0, 'What do the bands say, and how does CRPS use them?'),
        ...takeSlides(session2, ['Reading the bands'], 0),
        questionSlide(0, 'The dark band', QUESTIONS.midBand),
        ...takeSlides(session2, [CRPS_SLIDE], 0),
        questionSlide(0, 'A wider band and CRPS', QUESTIONS.crpsWideBand,
            <>Go back one slide and step to the end, so the two sliders show. Try a narrow and a wide band, first with what was reported close to the median, then far from it.</>),

        // Part 2: evaluation plots saved from Chap --------------------------------------------------------------------
        section(1, 'What does a plot show that a score does not?'),
        figureSlide(1, 'Three forecasts with the same median', BANDS_LEDE, () => <BandsFigure />, QUESTIONS.bandTooNarrow, true),
        figureSlide(1, 'The same median, three bands', BANDS_LEDE, () => <BandsFigure />, QUESTIONS.bandBestCrps, true),
        ...takeSlides(session2, ['Coverage'], 1),
        figureSlide(1, 'The three forecasts as scores', SCORES_LEDE, () => <BandScores />, QUESTIONS.rowOfWidest),
        figureSlide(1, 'Coverage on target', SCORES_LEDE, () => <BandScores />, QUESTIONS.coverageAndCrps),
        figureSlide(1, 'A forecast with no band', 'One number per week: the median, with no band around it.',
            () => <SinglePlot name="point" bands={false} label={`The median and the cases reported, ${WEEKS_AHEAD} weeks; the forecast has no band`} />, QUESTIONS.noBandCrps),
        figureSlide(1, 'What is wrong with this forecast?', 'One forecast from a backtest, with what was reported.',
            () => <SinglePlot name="biased_over" label={`The 80% and 50% bands, the median and the cases reported, ${WEEKS_AHEAD} weeks`} />, QUESTIONS.forecastTooHigh),
        provincesSlide('One model in three provinces', QUESTIONS.provinceWithProblem),
        provincesSlide('Good scores and a clear miss', QUESTIONS.scoreAndPlot),
        provincesSlide('The peak in province B', QUESTIONS.peakInProvinceB),
        provincesSlide('Before you use the model in province C', QUESTIONS.checkProvinceC),

        // Part 3: the table of models against the baseline model ------------------------------------------------------
        section(2, 'How do you read the table of models?'),
        ...takeSlides(session2, ['Configured models compared with the baseline model'], 2),
        questionSlide(2, 'Better than the baseline model', QUESTIONS.betterThanBaseline,
            <>Go back one slide and step forward once, so the table is compared with the baseline model.</>),
        questionSlide(2, 'Green on one metric, red on another', QUESTIONS.greenAndRed,
            <>Find the row in the same table, compared with the baseline model.</>),
        ...takeSlides(session2, ['How Chap compares a metric with a baseline'], 2),
        questionSlide(2, 'Coverage above the target', QUESTIONS.coverageOnTarget),

        // Part 4: overfitting, and choosing settings on a validation year ---------------------------------------------
        section(3, 'Why can a model fit the past and still forecast badly?'),
        ...takeSlides(session2, ['Overfitting'], 3),
        questionSlide(3, 'How many past months?', QUESTIONS.bestPastMonths,
            <>Go back one slide. Move the slider through all its steps, from 1 past month to 18, and watch how far off the model is on the held-out year.</>),
        ...takeSlides(session2, ['Training, validation and test'], 3),
        questionSlide(3, 'The pick, on the test year', QUESTIONS.pickOnTestYear,
            <>Go back one slide and find the ring in both maps. The line with the ring under the maps has the numbers.</>),
        questionSlide(3, 'Which number to trust', QUESTIONS.fairestNumber),

        // Part 5: the two experiments with many models ----------------------------------------------------------------
        section(4, 'How much can you trust the best of many models?'),
        ...takeSlides(session2, ['An experiment with 21 different models', 'The best model, one year later'], 4),
        questionSlide(4, 'Two winners, the year after', QUESTIONS.winnersYearAfter,
            <>Go back one slide and step to the end. Set the slider to 1997 and read the text next to the table, then set it to 1998.</>),
        ...takeSlides(session2, ['An experiment with more models in the evaluation', 'More models: the validation year and the next, on average'], 4),
        questionSlide(4, 'The gap between the lines', QUESTIONS.gapInLaos,
            <>Go back one slide and step forward once, so both lines show. Stay on Laos.</>),
        questionSlide(4, 'The line for the next year', QUESTIONS.pickGetsBetter),
        ...takeSlides(session2, ['When trying many models is risky'], 4),
        questionSlide(4, 'One of 30 is a little better', QUESTIONS.oneOfThirty),

        // Close -------------------------------------------------------------------------------------------------------
        {
            title: 'What was unclear?',
            part: 4,
            content: () => (
                <>
                    <Heading kicker="Last question" title="Tell us what was hard" />
                    <OpenQuestion
                        id={OPEN_QUESTION.id}
                        question={OPEN_QUESTION.question}
                        help="Optional. A word or a sentence is enough. Do not write names or private details."
                    />
                </>
            ),
        },
        {
            title: 'Your answers',
            part: 4,
            // Twenty-two answers with their explanations: a list to scroll through, at full size.
            scroll: true,
            content: () => (
                <>
                    <Heading kicker="Done" title="Your answers" lede="Thank you. Here is how you did, with the explanation for each question." />
                    <MyAnswersSummary questions={ALL_QUESTIONS} />
                </>
            ),
        },
    ],
};
