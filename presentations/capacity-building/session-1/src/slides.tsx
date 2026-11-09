import { Heading, SectionSlide, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BacktestTimeline, BacktestView, BaselineGrid, BaselineRules, Quadrant, Scoreboard } from '@learning-material/teaching';

const data = SYNTHETIC_DISTRICT;
const MODEL_CATALOG = 'https://models.edvinas.no/';
/** The hands-on follow-up: the same tools to click through, with questions whose answers are saved. */
const PRACTICE = '../session-1-practice/';

/** A question put to the room. Nothing to click: people answer aloud, the answer is in the speaker notes. */
const RoomQuestion = ({ question, options }: { question: string; options: string[] }) => (
    <div className="quiz">
        <p className="quiz-question">{question}</p>
        <div className="quiz-options">
            {options.map((option, index) => (
                <div key={option} className="quiz-option quiz-option-static">
                    <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                    {option}
                </div>
            ))}
        </div>
        <p className="quiz-feedback">Discuss in pairs, then answer together.</p>
    </div>
);

export const PARTS = ['What a model is', 'The four baselines', 'Evaluate a baseline first'];

const Section = ({ part, title, question }: { part: number; title: string; question: string }) => (
    <SectionSlide part={part} of={PARTS.length} title={title} question={question} />
);

export const session1: Presentation = {
    slug: 'session-1',
    label: 'Session 1',
    title: 'Start with common sense',
    parts: PARTS,
    slides: [
        {
            title: 'Start with common sense',
            kind: 'title',
            content: () => (
                <div className="title-slide">
                    <p className="eyebrow">Capacity building · Session 1</p>
                    <h1>Start with common sense</h1>
                    <p className="title-lede">What a model is, and why every forecast must first beat a simple guess.</p>
                    <ol className="title-parts">
                        {PARTS.map((part, index) => (
                            <li key={part}><span>{index + 1}</span>{part}</li>
                        ))}
                    </ol>
                </div>
            ),
        },
        {
            title: 'What you will be able to do',
            content: () => (
                <>
                    <Heading kicker="Today" title="By the end of this session you can…" />
                    <div className="goals">
                        <div className="goal"><span className="goal-icon">1</span><p>Explain the difference between a <strong>model template</strong> and a <strong>configured model</strong>.</p></div>
                        <div className="goal"><span className="goal-icon">2</span><p>Describe the <strong>four baselines</strong> in Chap in one sentence each.</p></div>
                        <div className="goal"><span className="goal-icon">3</span><p>Read a <strong>backtest</strong>: how far off a forecast was, and whether its range was honest.</p></div>
                    </div>
                    <p className="note">
                        All numbers in this session come from one made-up district, <strong>{data.name}</strong>, with six years of monthly
                        cases (2020–2025). The pattern is like malaria: a rainy-season peak around May, and a large outbreak in 2024.
                    </p>
                </>
            ),
        },
        {
            title: 'Part 1: What a model is',
            kind: 'section',
            part: 0,
            content: () => <Section part={0} title="What a model is" question="What do we actually mean when we say “a model”?" />,
        },
        {
            title: 'A model is a rule',
            part: 0,
            content: () => (
                <>
                    <Heading title="A model is a rule" lede="It turns what we already know into a guess about the coming months." />
                    <div className="flow">
                        <div className="flow-step">
                            <h3>Data in</h3>
                            <p>Monthly cases from DHIS2. Some models also use rainfall, temperature or population.</p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step flow-step-rule">
                            <h3>Rule</h3>
                            <p>Simple, like <em>“same as last year”</em>, or complex, like statistics or machine learning.</p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step">
                            <h3>Forecast out</h3>
                            <p>The most likely number of cases, <strong>and a range</strong> showing how sure the model is.</p>
                        </div>
                    </div>
                    <p className="note">
                        No forecast is certain. A good one is <strong>close</strong> to what happens and <strong>honest</strong> about how
                        unsure it is. Keep those two words in mind: we come back to them in part 3.
                    </p>
                </>
            ),
        },
        {
            title: 'Template and configured model',
            part: 0,
            content: () => (
                <>
                    <Heading title="Template and configured model" lede="Think of a blank form and a filled-in form." />
                    <table className="versus">
                        <thead>
                            <tr><th scope="col" /><th scope="col">Model template</th><th scope="col">Configured model</th></tr>
                        </thead>
                        <tbody>
                            <tr><th scope="row">What it is</th><td>A kind of model, with blanks to fill in</td><td>A template with every blank filled in</td></tr>
                            <tr><th scope="row">Like</th><td>A blank data entry form</td><td>The completed form</td></tr>
                            <tr><th scope="row">Can it forecast?</th><td className="off">No</td><td className="ok">Yes: you can train, test and run it</td></tr>
                            <tr><th scope="row">How many?</th><td>One</td><td>Many from the same template</td></tr>
                            <tr><th scope="row">Example</th><td><code>ewars_template</code></td><td><code>ewars_template:rain_only</code>, using rainfall, 2 months back</td></tr>
                        </tbody>
                    </table>
                    <p className="note">When we compare forecasts, we compare <strong>configured models</strong>, not templates.</p>
                </>
            ),
        },
        {
            title: 'Example: configure a model',
            part: 0,
            notes: 'Participants try this themselves in the practice presentation afterwards: changing the choices and watching the name change.',
            content: () => (
                <>
                    <Heading kicker="Example" title="From template to configured model" lede="Three choices turn the EWARS template into a model Chap can run." />
                    <div className="flow">
                        <div className="flow-step">
                            <h3>Template</h3>
                            <p><code>ewars_template</code></p>
                            <p>Blanks: which climate data, and how many months back to look.</p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step flow-step-rule">
                            <h3>Choices</h3>
                            <p>Use <strong>rainfall</strong> only.</p>
                            <p>Look <strong>2 months</strong> back: rain today means more mosquitoes later.</p>
                            <p>Name it <strong>rain_only</strong>.</p>
                        </div>
                        <span className="flow-arrow" aria-hidden="true">→</span>
                        <div className="flow-step">
                            <h3>Configured model</h3>
                            <p><code>ewars_template:rain_only</code></p>
                            <p>Every blank filled in. Chap can train, test and run it.</p>
                        </div>
                    </div>
                    <p className="note">Another set of choices from the same template, such as rainfall and temperature, is another configured model.</p>
                </>
            ),
        },
        {
            title: 'Question: template or configured?',
            part: 0,
            notes: 'Answer: B, a configured model. Every choice is filled in, so Chap can train, test and run it. The template is ewars_template, with the blanks still open. It is not a dataset: the data is what goes into the model.',
            content: () => (
                <>
                    <Heading kicker="Question for the room" title="Template or configured?" />
                    <RoomQuestion
                        question="A colleague takes the EWARS template, chooses rainfall only, looks 2 months back, and calls it “rain2”. What is ewars_template:rain2?"
                        options={['A model template', 'A configured model', 'A dataset']}
                    />
                </>
            ),
        },
        {
            title: 'Part 2: The four baselines',
            kind: 'section',
            part: 1,
            content: () => <Section part={1} title="The four baselines" question="What would a sensible person guess, with just a calculator?" />,
        },
        {
            title: 'Why start with a baseline?',
            part: 1,
            content: () => (
                <>
                    <Heading title="Why start with a baseline?" lede="A baseline is a common-sense forecast. Anyone could make it." />
                    <div className="quotes">
                        <blockquote>“Next May will look like earlier Mays.”</blockquote>
                        <blockquote>“Next month will be like this month.”</blockquote>
                        <blockquote>“It is usually about this many.”</blockquote>
                    </div>
                    <div className="cards cards-2">
                        <div className="card">
                            <h3>It sets the bar</h3>
                            <p>A complex model must beat these simple rules. If it cannot, it is not worth the extra data, effort and trust.</p>
                        </div>
                        <div className="card">
                            <h3>Chap does it for you</h3>
                            <p>Chap runs its baselines on the same data as every model you test, so there is always something to compare with.</p>
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: 'Meet the four baselines',
            part: 1,
            content: () => (
                <>
                    <Heading title="Meet the four baselines" lede="Four simple rules. Each pays attention to different things." />
                    <BaselineRules />
                </>
            ),
        },
        {
            title: 'Side by side',
            part: 1,
            content: () => (
                <>
                    <Heading
                        title="Side by side"
                        lede="Each forecasts the next six months. Orange is what was reported, blue the most likely value, the shaded bands how unsure it is. Look at the shape of the blue line and the width of the band."
                    />
                    <BaselineGrid data={data} />
                </>
            ),
        },
        {
            title: 'Question: which baseline notices?',
            part: 1,
            notes: 'Answer: B, seasonal shift persistence. It starts from the latest month, so a high January gives a high February. The seasonal median looks at earlier Februaries only. For the global median and the naive model, one extra month among six years of data barely moves the forecast.',
            content: () => (
                <>
                    <Heading kicker="Question for the room" title="Which baseline notices?" />
                    <RoomQuestion
                        question="This January, cases are twice as high as in any earlier January. Whose forecast for February goes up the most?"
                        options={['Seasonal median', 'Seasonal shift persistence', 'Global median', 'Naive model']}
                    />
                </>
            ),
        },
        {
            title: 'Part 3: Evaluate a baseline first',
            kind: 'section',
            part: 2,
            content: () => <Section part={2} title="Evaluate a baseline first" question="How do we know whether a forecast is any good, without waiting a year?" />,
        },
        {
            title: 'How a backtest works',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="How a backtest works"
                        lede="Pretend it is an earlier date. Hide what came after, forecast it, then compare with what was really reported."
                    />
                    <BacktestTimeline year="2025" />
                    <p className="note">
                        The model never sees the months it is tested on. Repeating from several starting points tells us whether it was
                        good in general, not just lucky once.
                    </p>
                </>
            ),
        },
        {
            title: 'Test a baseline: a normal year',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="Test a baseline: a normal year"
                        lede="Seasonal shift persistence, tested on 2025. Orange is what was reported. Blue is what it forecast, using only the data it had then."
                    />
                    <BacktestView data={data} year="2025" baseline="seasonal_shift_persistence" />
                </>
            ),
        },
        {
            title: 'Test a baseline: the outbreak year',
            part: 2,
            notes: 'Compare with the previous slide: same baseline, a harder year. Errors are larger, but it still follows the outbreak because it starts from the latest month.',
            content: () => (
                <>
                    <Heading title="The same baseline in the outbreak year" lede="Tested on 2024, when cases rose far above the usual season." />
                    <BacktestView data={data} year="2024" baseline="seasonal_shift_persistence" />
                </>
            ),
        },
        {
            title: 'Close and honest',
            part: 2,
            content: () => (
                <>
                    <Heading
                        title="Read both numbers together"
                        lede="Being close is not enough, and neither is a wide band. Here are all four baselines in the normal year, 2025."
                    />
                    <Quadrant data={data} year="2025" />
                </>
            ),
        },
        {
            title: 'Close and honest: the outbreak year',
            part: 2,
            content: () => (
                <>
                    <Heading title="The same picture in the outbreak year" lede="In 2024 the baselines land in different places." />
                    <Quadrant data={data} year="2024" />
                </>
            ),
        },
        {
            title: 'Scoreboard',
            part: 2,
            content: () => (
                <>
                    <Heading title="Scoreboard: which simple rule wins?" lede="It depends on the year. That is exactly why we test." />
                    <Scoreboard data={data} fixed />
                    <div className="cards cards-2">
                        <div className="card">
                            <h3>Normal year (2025)</h3>
                            <p>The two seasonal baselines are equally close. Knowing the season is what matters.</p>
                        </div>
                        <div className="card">
                            <h3>Outbreak year (2024)</h3>
                            <p>Seasonal shift persistence wins clearly: it follows the latest month, so it rises with the outbreak.</p>
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: 'Take home',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Summary" title="Take home" />
                    <ol className="takeaways">
                        <li>A <strong>template</strong> is a kind of model. A <strong>configured model</strong> is a template with your choices filled in, and it is what you test and use.</li>
                        <li>Chap has <strong>four baselines</strong>: common-sense rules that every model must beat.</li>
                        <li>A <strong>backtest</strong> hides the past from the model, then checks its forecasts against what was reported.</li>
                        <li>Judge with <strong>two numbers</strong>: how far off it was, and whether about 8 in 10 real values fell inside its band.</li>
                        <li>Test <strong>more than one period</strong>. A rule that wins in a normal year can lose in an outbreak year.</li>
                    </ol>
                </>
            ),
        },
        {
            title: 'Discuss and next steps',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="Your turn" title="Discuss" />
                    <ul className="discussion">
                        <li>Which of the four rules is closest to how your team guesses next month today?</li>
                        <li>Think of an unusual year in your district. Which baseline would have done best, and why?</li>
                        <li>If a new model is only a little better than the best baseline, would you trust it? What else would you want to know?</li>
                    </ul>
                    <div className="next">
                        <p>
                            <strong>See it in Chap:</strong> the{' '}
                            <a href={MODEL_CATALOG} target="_blank" rel="noreferrer">model catalog</a> compares every model with these
                            baselines.
                        </p>
                        <p>
                            <strong>Practise on your own:</strong> the <a href={PRACTICE}>Session 1 practice</a> lets you try these tools and
                            answer a few questions. Your trainer may give you a session code.
                        </p>
                        <p className="muted">Next session: covariates. Can climate data beat the baseline?</p>
                    </div>
                </>
            ),
        },
    ],
};
