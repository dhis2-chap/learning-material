import './crpsExamples.css';
import './certainty.css';
import { Callout, Heading, i18n, LivePoll, N_, rich, type QuizQuestion, type Slide } from '@learning-material/deck';
import { CERTAINTY_QUESTIONS } from '../questions';
import { QUIZ_ABOUT_RIGHT, QUIZ_TOO_CERTAIN, QUIZ_TOO_CERTAIN_WIDER } from './certainty.data';
import { ExampleChart } from './crpsExamples';
import { SAME_MEDIAN, scored, type ScoredForecast } from './crpsExamples.data';

// What we mean by a model that is too certain or too uncertain, from the planning notes for Session 3: count the weeks
// where what was reported is inside the 80% band, and relate that to the coverage metric.
//   1. The narrow and the wider invented band of 'Three forecasts with the same median', now with the weeks counted.
//      Too uncertain is one sentence: it cannot be seen from 12 weeks, and it is less often a problem.
//   2. Two quiz plots (certainty.data.ts), and between them the first one next to the same median with a wider band.

const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');
const [NARROW, WIDER] = SAME_MEDIAN.map(scored);

const Legend = ({ invented = true }: { invented?: boolean }) => (
    <p className="crps-example-legend">
        <span><i className="crps-example-key crps-example-key-hit" />{i18n.t('reported, inside the 80% band')}</span>
        <span><i className="crps-example-key crps-example-key-miss" />{i18n.t('reported, outside')}</span>
        <span><i className="crps-example-key crps-example-key-median" />{i18n.t('median')}</span>
        <span><i className="crps-example-key crps-example-key-wide" />{i18n.t('80% band')}</span>
        {invented && <span>{i18n.t('Invented forecasts.')}</span>}
    </p>
);

// 1 ---------------------------------------------------------------------------------------------------------------
const COUNTED: { forecast: ScoredForecast; verdict: string; tone: string }[] = [
    { forecast: NARROW, verdict: N_('Too certain'), tone: 'certainty-bad' },
    { forecast: WIDER, verdict: N_('About right'), tone: 'certainty-good' },
];
const COUNTED_TITLE = N_('Too certain and too uncertain');

export const tooCertainTooUncertain: Slide = {
    title: COUNTED_TITLE,
    part: 0,
    steps: 4,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(COUNTED_TITLE)} lede={i18n.t('An 80% band should hold what was reported in about 8 of 10 weeks.')} />
            <div className="crps-example-row" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                {COUNTED.map(({ forecast, verdict, tone }) => (
                    <div key={forecast.name} className="crps-example-item">
                        <h3>{i18n.t(forecast.name)}</h3>
                        <ExampleChart forecast={forecast} bands dots only80 maxY={118} width={560} height={155} />
                        <p className={`certainty-count${hide(step < 1)}`} aria-hidden={step < 1 || undefined}>
                            {rich(i18n.t('Inside the band: <strong>{{inside}} of {{weeks}} weeks</strong>', { inside: forecast.inside, weeks: forecast.weeks.length }))}
                        </p>
                        <p className={`certainty-verdict ${tone}${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>{i18n.t(verdict)}</p>
                    </div>
                ))}
            </div>
            <Legend />
            <div className={`crps-example-callout${hide(step < 3)}`} aria-hidden={step < 3 || undefined}>
                <Callout>
                    <p>
                        {i18n.t('The share inside the band is called coverage: Coverage 10-90 in Chap. Far below 80%, the model is too certain, and what is reported comes as a surprise.')}
                    </p>
                </Callout>
            </div>
            <p className={`certainty-says${hide(step < 4)}`} aria-hidden={step < 4 || undefined}>
                {i18n.t('A band can also be too wide. Then nearly every week is inside, over many weeks. That is less often a problem.')}
            </p>
        </>
    ),
};

// 2 ---------------------------------------------------------------------------------------------------------------
const QUIZ_PLOTS = [QUIZ_TOO_CERTAIN, QUIZ_ABOUT_RIGHT].map(scored);
const WIDER_PLOT = scored(QUIZ_TOO_CERTAIN_WIDER);
const QUIZ_KICKER = N_('Too certain or too uncertain');

/** One plot per question on the presenter's screen; phones show the question text. */
const quizSlide = (question: QuizQuestion, index: number): Slide => ({
    title: `${QUIZ_KICKER}: question ${index + 1}`,
    part: 0,
    live: [question],
    content: () => (
        <>
            <Heading
                kicker={i18n.t('Check')}
                title={i18n.t('{{kicker}}: question {{number}} of {{total}}', { kicker: i18n.t(QUIZ_KICKER), number: index + 1, total: CERTAINTY_QUESTIONS.length })}
            />
            <LivePoll
                question={question}
                figure={
                    <>
                        <ExampleChart forecast={QUIZ_PLOTS[index]} bands dots only80 maxY={130} width={900} height={190} />
                        <Legend />
                    </>
                }
            />
        </>
    ),
});

// After question 1: its forecast next to the same median with a wider band, which holds more weeks and has a lower CRPS.
const WIDER_TITLE = N_('The same median with a wider band');
const COMPARED = [
    { name: N_('The forecast in question 1'), forecast: QUIZ_PLOTS[0] },
    { name: N_('The same median, a wider band'), forecast: WIDER_PLOT },
];

export const widerBand: Slide = {
    title: WIDER_TITLE,
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(WIDER_TITLE)} />
            <div className="crps-example-row" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                {COMPARED.map(({ name, forecast }, index) => (
                    <div key={name} className={`crps-example-item${hide(index > step)}`} aria-hidden={index > step || undefined}>
                        <h3>{i18n.t(name)}</h3>
                        <ExampleChart forecast={forecast} bands dots only80 maxY={130} width={560} height={155} />
                        <p className="certainty-count">
                            {rich(i18n.t('Inside the band: <strong>{{inside}} of {{weeks}} weeks</strong>', { inside: forecast.inside, weeks: forecast.weeks.length }))}
                        </p>
                        <p className="certainty-count">
                            {rich(i18n.t('CRPS: <strong>{{crps}}</strong>', { crps: forecast.crps.toFixed(1) }))}
                        </p>
                    </div>
                ))}
            </div>
            <Legend />
            <div className={`crps-example-callout${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                <Callout>
                    <p>{i18n.t('The wider band holds more of the weeks, and the forecast gets a lower CRPS.')}</p>
                </Callout>
            </div>
        </>
    ),
};

export const certaintyQuiz: Slide[] = [quizSlide(CERTAINTY_QUESTIONS[0], 0), widerBand, quizSlide(CERTAINTY_QUESTIONS[1], 1)];
