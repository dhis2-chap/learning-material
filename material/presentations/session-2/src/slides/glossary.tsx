import './glossary.css';

// For the participants who asked for a glossary: the terms are on their own page of the learning material (the guide
// 'glossary'), so there is one place to come back to. The model terms slide links to it.

/** The glossary page, from /presentations/session-2/. */
const PAGE = '../../guides/glossary/';

/** One line saying that the glossary exists and where it is, under the model terms. */
export const GlossaryPointer = () => (
    <p className="glossary-pointer">
        <strong>New: a glossary.</strong> The terms we use are explained on one page:{' '}
        <a href={PAGE} target="_blank" rel="noreferrer">open the glossary →</a>
        <span className="muted">On the front page of the learning material, under Guides.</span>
    </p>
);
