import './crpsExamples.css';
import './certainty.css';
import { Callout, Heading, LivePoll, type QuizQuestion, type Slide } from '@learning-material/deck';
import { CERTAINTY_QUESTIONS } from '../questions';
import { QUIZ_ABOUT_RIGHT, QUIZ_TOO_CERTAIN, QUIZ_TOO_CERTAIN_WIDER } from './certainty.data';
import { ExampleChart } from './crpsExamples';
import { SAME_MEDIAN, scored, type ScoredForecast } from './crpsExamples.data';

// What we mean by a model that is too certain or too uncertain, from the planning notes for Session 3: count the weeks
// where what was reported is inside the 80% band, and relate that to the coverage metric.
//   1. The narrow and the wider invented band of 'Three forecasts with the same median', now with the weeks counted.
//      Too uncertain is one sentence: it cannot be seen from 12 weeks, and it is less often a problem.
//   2. Two quiz plots (certainty.data.ts).

const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');
const [NARROW, WIDER] = SAME_MEDIAN.map(scored);

const Legend = ({ invented = true }: { invented?: boolean }) => (
    <p className="crps-example-legend">
        <span><i className="crps-example-key crps-example-key-hit" />reported, inside the 80% band</span>
        <span><i className="crps-example-key crps-example-key-miss" />reported, outside</span>
        <span><i className="crps-example-key crps-example-key-median" />median</span>
        <span><i className="crps-example-key crps-example-key-wide" />80% band</span>
        {invented && <span>Invented forecasts.</span>}
    </p>
);

// 1 ---------------------------------------------------------------------------------------------------------------
const COUNTED: { forecast: ScoredForecast; verdict: string; tone: string }[] = [
    { forecast: NARROW, verdict: 'Too certain', tone: 'certainty-bad' },
    { forecast: WIDER, verdict: 'About right', tone: 'certainty-good' },
];
const COUNTED_TITLE = 'Too certain and too uncertain';

export const tooCertainTooUncertain: Slide = {
    title: COUNTED_TITLE,
    part: 0,
    steps: 4,
    content: ({ step }) => (
        <>
            <Heading title={COUNTED_TITLE} lede="An 80% band should hold what was reported in about 8 of 10 weeks." />
            <div className="crps-example-row" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                {COUNTED.map(({ forecast, verdict, tone }) => (
                    <div key={forecast.name} className="crps-example-item">
                        <h3>{forecast.name}</h3>
                        <ExampleChart forecast={forecast} bands dots only80 maxY={118} width={560} height={155} />
                        <p className={`certainty-count${hide(step < 1)}`} aria-hidden={step < 1 || undefined}>
                            Inside the band: <strong>{forecast.inside} of {forecast.weeks.length} weeks</strong>
                        </p>
                        <p className={`certainty-verdict ${tone}${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>{verdict}</p>
                    </div>
                ))}
            </div>
            <Legend />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>
                        The share inside the band is called coverage: Coverage 10-90 in Chap. Far below 80%, the model is too certain, and what is
                        reported comes as a surprise.
                    </p>
                </Callout>
            </div>
            <p className={`certainty-says${hide(step < 4)}`} aria-hidden={step < 4 || undefined}>
                A band can also be too wide. Then nearly every week is inside, over many weeks. That is less often a problem.
            </p>
        </>
    ),
};

// 2 ---------------------------------------------------------------------------------------------------------------
const QUIZ_PLOTS = [QUIZ_TOO_CERTAIN, QUIZ_ABOUT_RIGHT].map(scored);
const WIDER_PLOT = scored(QUIZ_TOO_CERTAIN_WIDER);
const QUIZ_KICKER = 'Too certain or too uncertain';

/**
 * One plot per question on the presenter's screen; phones show the question text. Question 1 has a step for after the
 * answer is shown: the same median with a wider band, which holds more weeks and has a lower CRPS.
 */
export const certaintyQuiz: Slide[] = CERTAINTY_QUESTIONS.map((question: QuizQuestion, index) => ({
    title: `${QUIZ_KICKER}: question ${index + 1}`,
    part: 0,
    live: [question],
    steps: index === 0 ? 1 : 0,
    content: ({ step }) => {
        const wider = index === 0 && step >= 1;
        return (
            <>
                <Heading kicker="Check" title={`${QUIZ_KICKER}: question ${index + 1} of ${CERTAINTY_QUESTIONS.length}`} />
                <LivePoll
                    question={question}
                    figure={
                        <>
                            <ExampleChart forecast={wider ? WIDER_PLOT : QUIZ_PLOTS[index]} bands dots only80 maxY={130} width={900} height={190} />
                            <Legend />
                            {index === 0 && (
                                <p className={`certainty-wider${hide(!wider)}`} aria-hidden={!wider || undefined}>
                                    The same median with a wider band: inside <strong>{WIDER_PLOT.inside} of {WIDER_PLOT.weeks.length} weeks</strong>, and
                                    CRPS <strong>{WIDER_PLOT.crps.toFixed(1)}</strong> instead of {QUIZ_PLOTS[0].crps.toFixed(1)}.
                                </p>
                            )}
                        </>
                    }
                />
            </>
        );
    },
}));
