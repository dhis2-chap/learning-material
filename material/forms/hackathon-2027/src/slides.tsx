import { Heading, i18n, N_, rich, type Presentation } from '@learning-material/deck';
import { InterestForm } from './InterestForm';
import './interest.css';

// One page: what is known about the hackathon so far, and an "I am interested" form that is not a sign-up. The team
// reads the answers on for-trainers/quiz-results (InterestAnswers), with the results key. Update the text here when
// more is decided.

const TITLE = N_('Climate hackathon, 2 and 3 February 2027');
const BLOCKS = 'https://chap-sandbox.dhis2.org/blocks/';

export const presentation: Presentation = {
    slug: 'hackathon-2027',
    label: N_('Hackathon'),
    title: TITLE,
    parts: [],
    feedback: false,
    slides: [
        {
            title: TITLE,
            scroll: true,
            content: () => (
                <div className="hackathon">
                    <Heading
                        kicker={i18n.t('Hackathon')}
                        title={i18n.t('Climate hackathon, 2 and 3 February 2027')}
                        lede={i18n.t('Two days of building apps and tools around Chap and the Open Geo Service, together with the Climate team. Bring an idea, team up with a few others and build it.')}
                    />
                    <dl className="hackathon-facts">
                        <dt>{i18n.t('When')}</dt>
                        <dd>{i18n.t('Tuesday 2 and Wednesday 3 February 2027.')}</dd>
                        <dt>{i18n.t('Where')}</dt>
                        <dd>{i18n.t('Online. Those who are in Oslo can take part in person, but we do not expect anyone to travel to Oslo for this.')}</dd>
                        <dt>{i18n.t('Who')}</dt>
                        <dd>{i18n.t('Open to anyone who works with Chap or the Open Geo Service, or wants to: country teams, HISP groups, implementers, developers and researchers.')}</dd>
                        <dt>{i18n.t('Sign-up')}</dt>
                        <dd>{rich(i18n.t('Not open yet. <link>Tell us that you are interested</link>, and we will write to you when it opens.'), { link: <a href="#interested" /> })}</dd>
                    </dl>

                    <h2>{i18n.t('What could you build?')}</h2>
                    <p>{i18n.t('Something you need, built on Chap, on the Open Geo Service, or on both. For example:')}</p>
                    <ul>
                        <li>{i18n.t('A dashboard that shows forecasts the way you want to see them.')}</li>
                        <li>{i18n.t('A DHIS2 app that fills a need in your own team.')}</li>
                        <li>{i18n.t('A tool that brings climate or other geographic data from the Open Geo Service into your work.')}</li>
                        <li>{i18n.t('A new component that others can reuse.')}</li>
                    </ul>
                    <p>{rich(i18n.t('The Chap components library (<link>Chap blocks</link>) gives you a head start on apps, and the Open Geo Service gives you climate and geographic data. Use one or both.'), { link: <a href={BLOCKS} /> })}</p>
                    <p>{i18n.t('No idea yet? Come anyway. You can join a team that works on someone else\'s idea.')}</p>

                    <h2>{i18n.t('How it will work')}</h2>
                    <p className="muted">{i18n.t('This is the plan so far. Details may change.')}</p>
                    <ul>
                        <li>{rich(i18n.t('<strong>Teams.</strong> You work in a team. You can sign up as a team or alone, and we help those who sign up alone to find a team.'))}</li>
                        <li>{rich(i18n.t('<strong>AI coding agents.</strong> Each team needs access to one AI coding agent. Not everyone on the team needs one.'))}</li>
                        <li>{rich(i18n.t('<strong>Servers.</strong> We set up Chap, DHIS2 and the Open Geo Service with demo data for the teams, so you can build without installing everything yourself. You are not expected to use your own country data.'))}</li>
                        <li>{rich(i18n.t('<strong>Presentations and a winner.</strong> On the second day each team presents what it has built, and one winner is chosen.'))}</li>
                    </ul>

                    <h2>{i18n.t('Schedule')}</h2>
                    <p className="muted">{i18n.t('Times are Central European Time (CET), the time in Oslo.')}</p>
                    <ul>
                        <li>{rich(i18n.t('<strong>Tuesday 2 February.</strong> We start at 10:00 with about an hour of introduction and forming teams. Then the teams develop on their own, but we are available to assist.'))}</li>
                        <li>{rich(i18n.t('<strong>Wednesday 3 February.</strong> The teams build until the presentations start at 13:00. We finish around 15:00.'))}</li>
                        <li>{i18n.t('We do not expect anyone to work in the evening.')}</li>
                    </ul>

                    <h2 id="interested">{i18n.t('I am interested')}</h2>
                    <p>{i18n.t('This is not a sign-up, and it does not commit you to anything. It tells us how many are interested, and lets us write to you when there is more information.')}</p>
                    <InterestForm />
                </div>
            ),
        },
    ],
};
