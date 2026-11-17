import './glossary.css';
import { Cards, Heading, type Slide } from '@learning-material/deck';
import { GLOSSARY, GLOSSARY_GROUPS } from './glossary.data';

// The terms of Session 1 and the recap in one place, for the participants who asked for a glossary. One column per
// group, shown one group per step. The terms are in glossary.data.ts.

const TITLE = 'Glossary';

const GlossaryColumns = ({ step }: { step: number }) => (
    <Cards>
        {GLOSSARY_GROUPS.map((group, index) => (
            <div className={index > step ? 'card glossary-group reveal-hidden' : 'card glossary-group'} aria-hidden={index > step || undefined} key={group}>
                <h3>{group}</h3>
                <dl>
                    {GLOSSARY.filter(item => item.group === group).map(item => (
                        <div key={item.term}>
                            <dt>{item.term}</dt>
                            <dd>
                                {item.definition}
                                {item.note && <span className="glossary-note"> {item.note}</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        ))}
    </Cards>
);

export const glossary: Slide = {
    title: TITLE,
    part: 0,
    steps: GLOSSARY_GROUPS.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} />
            <GlossaryColumns step={step} />
        </>
    ),
};
