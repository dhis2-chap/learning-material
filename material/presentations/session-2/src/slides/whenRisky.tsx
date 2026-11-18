import './choosingGoals.css';
import { Callout, Heading, type Slide } from '@learning-material/deck';

// Part 3, after the three points: when trying many models is risky and when it is less so. From the planning notes
// for Session 2 ("A scary place to be").

const TITLE = 'When trying many models is risky';

/** Classes and aria for a part of the slide that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

export const whenRisky: Slide = {
    title: TITLE,
    part: 2,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} />
            <div className="cards cards-2 choosing-levels">
                <div className="card">
                    <h3>Risky</h3>
                    <p>Most of the models you try are no better than the baseline model.</p>
                    <p>You keep trying new models until one is better.</p>
                    <p>That model has most likely been lucky.</p>
                </div>
                <div {...reveal('card', step < 1)}>
                    <h3>Less risky</h3>
                    <p>Several models are each clearly better than the baseline model.</p>
                    <p>A new model that is better than these is likely to be good, as long as you:</p>
                    <ul>
                        <li>only try models you expect to do well</li>
                        <li>remember that the score of the best model is likely to be too optimistic</li>
                    </ul>
                </div>
            </div>
            <div {...reveal('choosing-callout', step < 2)}>
                <Callout>A simple model like seasonal shift persistence is often quite good. It is easier to go wrong when you try many advanced models.</Callout>
            </div>
        </>
    ),
};
