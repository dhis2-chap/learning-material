import { Heading, i18n, N_, rich, type Presentation } from '@learning-material/deck';
import { InterestForm } from './InterestForm';
import './interest.css';

// One page: what is known about the hackathon so far, and an "I am interested" form that is not a sign-up. The team
// reads the answers on for-trainers/quiz-results (InterestAnswers), with the results key. Update the text here when
// more is decided.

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
                        lede={i18n.t('We will host a two-day hackathon with focus on developing software around Chap.')}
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
                        <li>{i18n.t('It will also be open to work on data and other things related to the Open Geo Service, for those who want that.')}</li>
                    </ul>

                    <h2>{i18n.t('How it will work')}</h2>
                    <p className="muted">{i18n.t('This is the plan so far. Details may change.')}</p>
                    <ul>
                        <li>{rich(i18n.t('<strong>Teams.</strong> You work in a team. You can sign up as a team or alone, and we help those who sign up alone to find a team.'))}</li>
                        <li>{rich(i18n.t('<strong>AI coding agents.</strong> Each team needs access to one AI coding agent. Not everyone on the team needs one.'))}</li>
                        <li>{rich(i18n.t('<strong>Servers.</strong> We set up Chap and DHIS2 with demo data for the teams, so you can build without installing everything yourself. You are not expected to use your own country data.'))}</li>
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
