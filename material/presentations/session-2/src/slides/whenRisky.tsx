import './choosingGoals.css';
import { Callout, Heading, i18n, N_, type Slide } from '@learning-material/deck';

// Part 3, after the three points: when trying many models is risky and when it is less so. From the planning notes
// for Session 2 ("A scary place to be").

const TITLE = N_('When trying many models is risky');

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
            <Heading title={i18n.t(TITLE)} />
            <div className="cards cards-2 choosing-levels">
                <div className="card">
                    <h3>{i18n.t('Risky')}</h3>
                    <p>{i18n.t('Most of the models you try are no better than the baseline model.')}</p>
                    <p>{i18n.t('You keep trying new models until one is better.')}</p>
                    <p>{i18n.t('That model has most likely been lucky.')}</p>
                </div>
                <div {...reveal('card', step < 1)}>
                    <h3>{i18n.t('Less risky')}</h3>
                    <p>{i18n.t('Several models are each clearly better than the baseline model.')}</p>
                    <p>{i18n.t('A new model that is better than these is likely to be good, as long as you:')}</p>
                    <ul>
                        <li>{i18n.t('only try models you expect to do well')}</li>
                        <li>{i18n.t('remember that the score of the best model is likely to be too optimistic')}</li>
                    </ul>
                </div>
            </div>
            <div {...reveal('choosing-callout', step < 2)}>
                <Callout>{i18n.t('A simple model like seasonal shift persistence is often quite good. It is easier to go wrong when you try many advanced models.')}</Callout>
            </div>
        </>
    ),
};
