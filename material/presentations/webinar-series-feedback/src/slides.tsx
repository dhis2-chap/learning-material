import './slides.css';
import { Heading, i18n, LivePoll, N_, Note, Points, rich, type Presentation } from '@learning-material/deck';
import { FORMAT_QUESTION, TOPICS_QUESTION } from './questions';

// Three slides for the end of a webinar: is the format working, what should the January webinars cover, and the
// Climate hackathon in February. The two questions are answered from phones (QR code on the slide). The hackathon
// slide is a short summary of forms/hackathon-2027: change it when that page changes.

const TITLE = N_('Feedback on the webinar series and plans for early 2027');
const LABEL = N_('Webinar series · Feedback');

/** The hackathon page, by its short link, so it is easy to read off the screen and type. */
const HACKATHON = 'https://chap-sandbox.dhis2.org/learning-material/hackathon-2027/';
const HACKATHON_TEXT = 'chap-sandbox.dhis2.org/learning-material/hackathon-2027';

const HACKATHON_POINTS = [
    N_('<strong>Online.</strong> Open to anyone who works with Chap or the Open Geo Service, or wants to.'),
    N_('<strong>In teams.</strong> Each team needs access to one AI coding agent. We set up servers with demo data.'),
    N_('<strong>Sign-up is not open yet.</strong> Tell us on the hackathon page that you are interested.'),
];

export const presentation: Presentation = {
    slug: 'webinar-series-feedback',
    label: LABEL,
    title: TITLE,
    parts: [],
    slides: [
        {
            title: N_('Feedback on the webinar series'),
            live: [FORMAT_QUESTION],
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('The webinar series so far')} />
                    <div className="feedback-poll"><LivePoll question={FORMAT_QUESTION} /></div>
                </>
            ),
        },
        {
            title: N_('Topics for the webinars in January'),
            live: [TOPICS_QUESTION],
            content: () => (
                <>
                    <Heading kicker={i18n.t('Your feedback')} title={i18n.t('Topics for the webinars in January')} />
                    <div className="feedback-poll"><LivePoll question={TOPICS_QUESTION} /></div>
                </>
            ),
        },
        {
            title: N_('Climate hackathon, 2 and 3 February 2027'),
            steps: HACKATHON_POINTS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        kicker={i18n.t('Coming up')}
                        title={i18n.t('Climate hackathon, 2 and 3 February 2027')}
                        lede={i18n.t('Two days of building apps and tools around Chap and the Open Geo Service, together with the Climate team.')}
                    />
                    <Points step={step} items={HACKATHON_POINTS.map(item => rich(i18n.t(item)))} />
                    <p className="hackathon-link"><a href={HACKATHON} target="_blank" rel="noreferrer">{HACKATHON_TEXT}</a></p>
                    <Note>{i18n.t('This is the plan so far. Details may change.')}</Note>
                </>
            ),
        },
    ],
};
