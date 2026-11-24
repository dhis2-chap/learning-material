import './choosingGoals.css';
import { Callout, Goals, Heading, type Slide } from '@learning-material/deck';

// Part 2, after the flow and its table: what the flow is for, and that picking the best of many is risky in the
// same way as overfitting, one level up. Both from the planning notes for Session 2 ("What is the goal of this evaluation flow?").

/** Classes and aria for a part of the slide that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

const GOALS = [
    <><strong>Better than the baseline model.</strong> The configured model we pick forecasts better than the baseline model.</>,
    <><strong>The best of those we tried.</strong> We pick the best configured model among all we evaluated.</>,
    <><strong>We know how good it is.</strong> How well will it forecast data it has not seen, for example next year?</>,
];

export const flowGoals: Slide = {
    title: 'What we want when we choose a model',
    part: 1,
    steps: GOALS.length,
    content: ({ step }) => (
        <>
            <Heading title="What we want when we choose a model" />
            <Goals step={step} items={GOALS} />
            <div {...reveal('choosing-callout', step < GOALS.length)}>
                <Callout>A backtest emulates forecasting the future. Doing well on the backtest is not the goal in itself.</Callout>
            </div>
        </>
    ),
};

// Not in the deck for now: taken out on 2026-11-18, to come back to later.
export const choosingOverfits: Slide = {
    title: 'Choosing the best of many models is risky',
    part: 1,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title="Choosing the best of many models is risky" />
            <div className="cards cards-2 choosing-levels">
                <div className="card">
                    <h3>Overfitting</h3>
                    <p>Training fits the model closely to the data it trains on.</p>
                    <p>It forecasts that data well, and new data worse.</p>
                </div>
                <div {...reveal('card', step < 1)}>
                    <h3>Choosing the best of many models</h3>
                    <p>We try many configured models and keep the one with the best backtest.</p>
                    <p>It forecasts the backtest data well, and may forecast new data worse.</p>
                </div>
            </div>
            <div {...reveal('choosing-callout', step < 2)}>
                <Callout>This is like overfitting, one level up: not one model fitted to its training data, but our choice fitted to the backtest. The rest of this session is about this risk.</Callout>
            </div>
        </>
    ),
};
