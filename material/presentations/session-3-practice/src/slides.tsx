import './practice.css';
import type { ReactNode } from 'react';
import { Heading, MyAnswersSummary, Quiz, SessionCode, takeSlides, type Presentation, type QuizQuestion } from '@learning-material/deck';
import { skillRatio } from '@learning-material/session-2/compare';
import { EvaluationPlot, PlotLegend } from '@learning-material/session-2-practice/EvaluationPlot';
import { sharedMax, weekNumber, type PlotData } from '@learning-material/session-2-practice/plots';
import { presentation as session3 } from '@learning-material/session-3/slides';
import { BASELINE, chap, PLOTTED, PROVINCES } from './chap-data';
import { ALL_QUESTIONS, QUESTIONS } from './questions';

// The self-paced follow-up to Session 3, and to the three sessions together: larger tasks that follow one evaluation
// from the table of models to what you report, with a question per step. The table and the plots are saved from Chap
// (chap-data.ts). Answers are saved under the question ids when a session code is set.
// A draft with the first task only.

const TITLE = 'Practice after Session 3';
const LABEL = 'Session 3 · Practice';
export const PARTS = ['Task 1: pick a configured model'];

type Slide = Presentation['slides'][number];

const { models, casePlots } = chap.data;
const BEST = PLOTTED[0];
const WEEKS_AHEAD = casePlots.plots[0].weeks.length;
const FIRST_WEEK = weekNumber(casePlots.splitPeriod);
/** The target of Chap's coverage_10_90. */
const COVERAGE_TARGET = 0.8;
const SIMULATED = 'The cases are simulated.';
const one = (value: number) => value.toFixed(1);
const percent = (share: number) => `${Math.round(share * 100)}%`;

const baselineCrps = models.find(item => item.model === BASELINE)?.crps;
if (baselineCrps == null) throw new Error(`The saved Chap data has no CRPS for ${BASELINE}`);

/** Every configured model of the evaluation, best CRPS first, compared with the baseline model the way Chap does. */
const CaseTable = () => (
    <div>
        <table className="practice-table case-table">
            <thead>
                <tr>
                    <th>Configured model</th>
                    <th className="practice-num">CRPS</th>
                    <th>Compared with baseline model</th>
                    <th className="practice-num">Coverage 10-90</th>
                </tr>
            </thead>
            <tbody>
                {models.map(item => {
                    if (item.crps === null || item.coverage_10_90 === null) throw new Error(`The saved Chap data has no scores for ${item.model}`);
                    const skill = skillRatio(item.crps, baselineCrps);
                    return (
                        <tr key={item.id} className={item.model === BASELINE ? 'case-baseline' : undefined}>
                            <th><code>{item.model}</code></th>
                            <td className="practice-num">{one(item.crps)}</td>
                            {item.model === BASELINE
                                ? <td>Baseline model</td>
                                : <td className={skill >= 0 ? 'practice-better' : 'case-worse'}>{percent(Math.abs(skill))} {skill >= 0 ? 'better' : 'worse'}</td>}
                            <td className="practice-num">{(item.coverage_10_90 * 100).toFixed(1)}%</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
        <p className="practice-caption">
            {casePlots.backtest.orgUnits} provinces, {casePlots.backtest.splits} split points, {WEEKS_AHEAD} weeks ahead. CRPS: lower is better. Coverage 10-90: how
            often what was reported is inside the 80% band; the target is {percent(COVERAGE_TARGET)}. {SIMULATED}
        </p>
    </div>
);

const plotOf = (model: string, orgUnit: string): PlotData => {
    const found = casePlots.plots.find(plot => plot.model === model && plot.orgUnit === orgUnit);
    if (!found) throw new Error(`The saved Chap data has no plot of ${model} for ${orgUnit}`);
    return found;
};

/** The best model and the baseline model in two provinces; the two plots of a province share a y axis. */
const CasePlots = () => (
    <div>
        <PlotLegend />
        <div className="case-plots">
            {PROVINCES.flatMap((orgUnit, index) => {
                const province = `Province ${'AB'[index]}`;
                const pair = [plotOf(BEST, orgUnit), plotOf(BASELINE, orgUnit)];
                const max = sharedMax(pair) * 1.02;
                return pair.map((plot, column) => {
                    const title = `${province}: ${column === 0 ? 'the model' : 'baseline model'}`;
                    return (
                        <figure className="practice-figure" key={`${orgUnit}-${plot.model}`}>
                            <h3>{title}</h3>
                            <EvaluationPlot plot={plot} width={330} height={178} max={max} label={`${title}: the 80% and 50% bands, the median and the cases reported, ${WEEKS_AHEAD} weeks`} />
                        </figure>
                    );
                });
            })}
        </div>
        <p className="practice-caption">
            The model is <code>{BEST}</code>. One forecast of the backtest, {WEEKS_AHEAD} weeks ahead from week {FIRST_WEEK}, in two of the{' '}
            {casePlots.backtest.orgUnits} provinces. {SIMULATED}
        </p>
    </div>
);

/** A step of the task: what you look at on the left, the question about it on the right. */
const stepSlide = (step: number, title: string, figure: () => ReactNode, question: QuizQuestion, layout = 'practice-ask case-ask'): Slide => ({
    title,
    part: 0,
    content: () => (
        <>
            <Heading kicker={`Task 1 · Question ${step} of ${ALL_QUESTIONS.length}`} title={title} />
            <div className={layout}>
                {figure()}
                <Quiz {...question} />
            </div>
        </>
    ),
});

export const presentation: Presentation = {
    slug: 'session-3-practice',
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
                    <p className="title-lede">Larger tasks that put the three sessions together: one evaluation, from the table of models to what you report.</p>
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
                                Each answer you pick, including wrong ones. Nothing about you: no name, no email. Your browser gets a random
                                number, so we can tell answers apart.
                            </p>
                        </div>
                        <div className="card">
                            <h3>How it works</h3>
                            <p>
                                Each task is one evaluation that you follow from start to end, with a question per step. The questions are
                                about the main ideas of the three sessions, not the details.
                            </p>
                        </div>
                    </div>
                    <SessionCode />
                    <p className="note">Wrong answers are the most useful to us: they show what we should explain better.</p>
                </>
            ),
        },

        // Task 1: one evaluation of eight configured models, followed along the best-practice path ----------------------
        ...takeSlides(session3, ['Best practice for evaluating models'], 0),
        {
            title: 'Task 1: pick a configured model',
            part: 0,
            content: () => (
                <>
                    <Heading
                        kicker="Task 1"
                        title="Pick a configured model"
                        lede={`Your team wants to forecast dengue cases ${WEEKS_AHEAD} weeks ahead in ${casePlots.backtest.orgUnits} provinces.`}
                    />
                    <div className="practice-ask case-ask">
                        <CaseTable />
                        <div className="card">
                            <h3>What to do</h3>
                            <p>You have evaluated eight configured models in Chap, on the same data and split points.</p>
                            <p>
                                Follow the steps of the last slide: read the table, look at the evaluation plots, think about selection bias,
                                and decide what to report. There are {ALL_QUESTIONS.length} questions.
                            </p>
                            <p>The table and the plots are saved from Chap. Go back to this slide as often as you like.</p>
                        </div>
                    </div>
                </>
            ),
        },
        stepSlide(1, 'A score on its own', () => <CaseTable />, QUESTIONS.scoreAlone),
        stepSlide(2, 'A model from another evaluation', () => <CaseTable />, QUESTIONS.otherEvaluation),
        stepSlide(3, 'The best model and the baseline model in two provinces', () => <CasePlots />, QUESTIONS.plotsAdd, 'practice-ask'),
        stepSlide(4, 'The best of eight', () => <CaseTable />, QUESTIONS.whereBiasMatters),
        stepSlide(5, 'What you report', () => <CaseTable />, QUESTIONS.whatToReport),

        {
            title: 'Your answers',
            part: 0,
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
