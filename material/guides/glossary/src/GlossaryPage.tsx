import './glossary.css';
import { useState } from 'react';
import { GLOSSARY, GLOSSARY_GROUPS, termId } from './terms';

/** The learning material's front page, from /<collection>/<slug>/. */
const SITE = '../../';

const matches = (query: string, ...texts: (string | undefined)[]) => texts.some(text => text?.toLowerCase().includes(query));

/** Every term on one page, by group, with a search field. Each term has its own link (`#configured-model`). */
export const GlossaryPage = () => {
    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();
    const found = GLOSSARY.filter(item => !query || matches(query, item.term, item.definition, item.note));
    return (
        <div className="glossary-page">
            <header className="glossary-top">
                <a href={SITE}>← Chap learning material</a>
            </header>
            <main>
                <h1>Glossary</h1>
                <p className="glossary-lede">
                    The words used in the sessions on models, evaluation and metrics, each explained in a sentence or two.
                </p>
                <input className="glossary-search" type="search" value={search} onChange={event => setSearch(event.target.value)}
                    placeholder="Search the terms" aria-label="Search the terms" />
                {found.length === 0 && <p className="glossary-none">No term matches “{search.trim()}”.</p>}
                {GLOSSARY_GROUPS.map(group => {
                    const terms = found.filter(item => item.group === group);
                    return terms.length > 0 && (
                        <section key={group}>
                            <h2>{group}</h2>
                            <dl>
                                {terms.map(item => (
                                    <div key={item.term} id={termId(item.term)}>
                                        <dt><a href={`#${termId(item.term)}`}>{item.term}</a></dt>
                                        <dd>
                                            {item.definition}
                                            {item.note && <span className="glossary-note"> {item.note}</span>}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    );
                })}
            </main>
        </div>
    );
};
