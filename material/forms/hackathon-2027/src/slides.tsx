import { Heading, i18n, N_, rich, type Presentation } from '@learning-material/deck';
import { InterestForm } from './InterestForm';
import './interest.css';

// One page: what is known about the hackathon so far, and an "I am interested" form that is not a sign-up. The team
// reads the answers on for-trainers/quiz-results (InterestAnswers), with the results key. Update the text here when
// more is decided; what is not decided is listed under "Not decided yet".

const TITLE = N_('Chap hackathon, 2 and 3 February 2027');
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
                        title={i18n.t('Chap hackathon, 2 and 3 February 2027')}
                        lede={i18n.t('Two days of building apps and functionality around Chap, in teams, with AI coding agents. This page says what we know so far. Some things are not decided yet.')}
                    />
                    <dl className="hackathon-facts">
                        <dt>{i18n.t('When')}</dt>
                        <dd>{i18n.t('Tuesday 2 and Wednesday 3 February 2027.')}</dd>
                        <dt>{i18n.t('Where')}</dt>
                        <dd>{i18n.t('Online. Those who are in Oslo can take part in person, but we do not expect anyone to travel to Oslo for this.')}</dd>
                        <dt>{i18n.t('Who')}</dt>
                        <dd>{i18n.t('Open to anyone who works with Chap or wants to: country teams, HISP groups, implementers, developers and researchers.')}</dd>
                        <dt>{i18n.t('Sign-up')}</dt>
                        <dd>{rich(i18n.t('Not open yet. <link>Tell us that you are interested</link>, and we will write to you when it opens.'), { link: <a href="#interested" /> })}</dd>
                    </dl>

                    <h2>{i18n.t('What you can work on')}</h2>
                    <ul>
                        <li>{rich(i18n.t('The hackathon is about Chap and the Chap components library (<link>Chap blocks</link>): building apps or functionality around Chap, for example a dashboard or a prototype for your own use.'), { link: <a href={BLOCKS} /> })}</li>
                        <li>{i18n.t('It will probably also be open to work on data and other things related to the Open Geo Service, for those who want that.')}</li>
                    </ul>

                    <h2>{i18n.t('How it will work')}</h2>
                    <p className="muted">{i18n.t('This is the plan so far. Details may change.')}</p>
                    <ul>
                        <li>{rich(i18n.t('<strong>Teams.</strong> You work in a team. You can sign up as a team or alone, and we help those who sign up alone to find a team.'))}</li>
                        <li>{rich(i18n.t('<strong>AI coding agents.</strong> Each team needs access to one AI coding agent. Not everyone on the team needs one. We cannot pay for licences.'))}</li>
                        <li>{rich(i18n.t('<strong>Servers.</strong> We set up Chap and DHIS2 with demo data for the teams, so you can build without installing everything yourself.'))}</li>
                        <li>{rich(i18n.t('<strong>Demo data only.</strong> No real country data goes into the coding agents.'))}</li>
                        <li>{rich(i18n.t('<strong>Setup before the first day.</strong> Everyone goes through a setup guide beforehand, so the two days go to building and not to installing. We send the guide in good time.'))}</li>
                        <li>{rich(i18n.t('<strong>Presentations and a winner.</strong> On the second day each team presents what it has built, and one winner is chosen.'))}</li>
                    </ul>

                    <h2>{i18n.t('Schedule')}</h2>
                    <p className="muted">{i18n.t('Times are Central European Time (CET), the time in Oslo.')}</p>
                    <ul>
                        <li>{rich(i18n.t('<strong>Tuesday 2 February.</strong> We start at 10:00 with about an hour of introduction and forming teams. Then the teams build.'))}</li>
                        <li>{rich(i18n.t('<strong>Wednesday 3 February.</strong> The teams build until the presentations start at 13:00. We finish around 15:00.'))}</li>
                        <li>{i18n.t('We do not expect anyone to work in the evening.')}</li>
                    </ul>

                    <h2>{i18n.t('Not decided yet')}</h2>
                    <ul>
                        <li>{i18n.t('When sign-up opens, and how many teams there is room for.')}</li>
                        <li>{i18n.t('How the winner is chosen.')}</li>
                        <li>{i18n.t('How much of the Open Geo Service will be part of it.')}</li>
                    </ul>
                    <p>{i18n.t('We update this page when we know more.')}</p>

                    <h2 id="interested">{i18n.t('I am interested')}</h2>
                    <p>{i18n.t('This is not a sign-up, and it does not commit you to anything. It tells us how many are interested, and lets us write to you when there is more information.')}</p>
                    <InterestForm />
                </div>
            ),
        },
    ],
};
