import './glossary.css';
import { Cards, Heading, type Slide } from '@learning-material/deck';
import { GLOSSARY, GLOSSARY_GROUPS, termId } from '@learning-material/glossary/terms';

// For the participants who asked for a glossary: the terms are on their own page of the learning material (the guide
// 'glossary'), so there is one place to come back to. The slide names the terms and links to the page.

const TITLE = 'Glossary';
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

export const glossary: Slide = {
    title: TITLE,
    part: 0,
    content: () => (
        <>
            <Heading title={TITLE} lede="All these terms are explained on one page of the learning material, to come back to when you need it." />
            <Cards>
                {GLOSSARY_GROUPS.map(group => (
                    <div className="card glossary-group" key={group}>
                        <h3>{group}</h3>
                        <ul>
                            {GLOSSARY.filter(item => item.group === group).map(item => (
                                <li key={item.term}><a href={`${PAGE}#${termId(item.term)}`} target="_blank" rel="noreferrer">{item.term}</a></li>
                            ))}
                        </ul>
                    </div>
                ))}
            </Cards>
            <p className="glossary-link">
                <a href={PAGE} target="_blank" rel="noreferrer">Open the glossary →</a>
                <span className="muted">On the front page of the learning material, under Guides.</span>
            </p>
        </>
    ),
};
