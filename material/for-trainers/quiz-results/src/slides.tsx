import { Heading, i18n, N_, rich, type Presentation } from '@learning-material/deck';
import { FeedbackView } from './FeedbackView';
import { ResultsView } from './ResultsView';

const PRACTICE = '../../presentations/session-1-practice/';

export const presentation: Presentation = {
    slug: 'quiz-results',
    label: N_('Quiz results'),
    title: N_('Where people go wrong'),
    parts: [N_('Results'), N_('Slide feedback'), N_('Running a practice')],
    feedback: false,
    slides: [
        {
            title: N_('Results'),
            part: 0,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('Where people go wrong')}
                        lede={i18n.t('For each question: how many got it right on their first try, and which wrong answers they picked first. The hardest questions come first.')}
                    />
                    <ResultsView />
                </>
            ),
        },
        {
            title: N_('Slide feedback'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        title={i18n.t('What people said about the slides')}
                        lede={i18n.t('Thumbs up and down on whether a slide was clear, and the comments and questions people wrote under it. The slide with the latest feedback comes first.')}
                    />
                    <FeedbackView />
                </>
            ),
        },
        {
            title: N_('Running a practice'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('For trainers')} title={i18n.t('Running a practice after a session')} />
                    <ol className="takeaways">
                        <li>
                            {rich(i18n.t('Pick a session code for the workshop, such as <code>MW-2026-11</code>: letters, digits and hyphens.'))}
                        </li>
                        <li>
                            {rich(i18n.t('Share the link with the code in it, so nobody has to type it: <link/>.'), {
                                link: <a href={`${PRACTICE}?session=MW-2026-11`}><code>{'…/session-1-practice/?session=MW-2026-11'}</code></a>,
                            })}
                        </li>
                        <li>
                            {i18n.t('Ask people to answer on their own, without looking things up. Their first pick is what tells us most.')}
                        </li>
                        <li>
                            {i18n.t('Afterwards, open the results here and filter on the code. Start the next session with the question most people got wrong.')}
                        </li>
                    </ol>
                    <p className="note">
                        {i18n.t('Answers are anonymous: a random number per browser, the session code, and the picks. They are saved by the answers service on the hosted site, so practice links on other hosts do not save anything.')}
                    </p>
                </>
            ),
        },
    ],
};
