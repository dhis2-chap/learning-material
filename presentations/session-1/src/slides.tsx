import { Heading, Quiz, SectionSlide, type Presentation } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { BacktestTimeline, BacktestView, BaselineExplorer, BaselineGrid, Quadrant, Scoreboard, TemplatePlayground } from '@learning-material/teaching';

const data = SYNTHETIC_DISTRICT;
const MODEL_CATALOG = 'https://models.edvinas.no/';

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
            title: 'Try it: configure a model',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Hands on" title="Try it: configure a model" />
                    <TemplatePlayground />
                </>
            ),
        },
        {
            title: 'Check: template or configured?',
            part: 0,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Template or configured?" />
                    <Quiz
                        question="A colleague takes the EWARS template, chooses rainfall only, looks 2 months back, and calls it “rain2”. What is ewars_template:rain2?"
                        options={[
                            { label: 'A model template', explanation: 'The template is ewars_template, with the blanks still open. rain2 has them filled in.' },
                            { label: 'A configured model', correct: true, explanation: 'Every choice is filled in, so Chap can train, test and run it.' },
                            { label: 'A dataset', explanation: 'The data is what goes into the model. rain2 is a description of the model itself.' },
                        ]}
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
                    <Heading
                        title="Meet the four baselines"
                        lede="Pick one to see its forecast for the next six months. Orange is what was reported, blue the most likely value, and the shaded bands how unsure it is."
                    />
                    <BaselineExplorer data={data} />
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
                        lede="Same data, same scale. Look at the shape of the blue line and the width of the band."
                    />
                    <BaselineGrid data={data} />
                </>
            ),
        },
        {
            title: 'Check: which baseline notices?',
            part: 1,
            content: () => (
                <>
                    <Heading kicker="Quick check" title="Which baseline notices?" />
                    <Quiz
                        question="This January, cases are twice as high as in any earlier January. Whose forecast for February goes up the most?"
                        options={[
                            { label: 'Seasonal median', explanation: 'It looks at earlier Februaries only. One unusual January hardly changes it.' },
                            { label: 'Seasonal shift persistence', correct: true, explanation: 'It starts from the latest month, so a high January gives a high February.' },
                            { label: 'Global median', explanation: 'One extra month among six years of data barely moves the middle value.' },
                            { label: 'Naive model', explanation: 'One extra month among six years of data moves the average only a little.' },
                        ]}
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
                    <BacktestTimeline />
                    <p className="note">
                        The model never sees the months it is tested on. Repeating from several starting points tells us whether it was
                        good in general, not just lucky once.
                    </p>
                </>
            ),
        },
        {
            title: 'Test a baseline',
            part: 2,
            content: () => (
                <>
                    <Heading title="Test a baseline" lede="Orange is what was reported. Blue is what the baseline forecast, using only the data it had then." />
                    <BacktestView data={data} />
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
                        lede="Being close is not enough, and neither is a wide band. Switch the year: the picture changes."
                    />
                    <Quadrant data={data} />
                </>
            ),
        },
        {
            title: 'Scoreboard',
            part: 2,
            content: () => (
                <>
                    <Heading title="Scoreboard: which simple rule wins?" lede="It depends on the year. That is exactly why we test." />
                    <Scoreboard data={data} />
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
                        <p className="muted">Next session: covariates. Can climate data beat the baseline?</p>
                    </div>
                </>
            ),
        },
    ],
};
