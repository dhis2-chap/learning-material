import { Heading, type Presentation } from '@learning-material/deck';
import { FeedbackView } from './FeedbackView';
import { ResultsView } from './ResultsView';

const PRACTICE = '../../presentations/session-1-practice/';

export const presentation: Presentation = {
    slug: 'quiz-results',
    label: 'Quiz results',
    title: 'Where people go wrong',
    parts: ['Results', 'Slide feedback', 'Running a practice'],
    feedback: false,
    slides: [
        {
            title: 'Results',
            part: 0,
            content: () => (
                <>
                    <Heading
                        title="Where people go wrong"
                        lede="For each question: how many got it right on their first try, and which wrong answers they picked first. The hardest questions come first."
                    />
                    <ResultsView />
                </>
            ),
        },
        {
            title: 'Slide feedback',
            part: 1,
            content: () => (
                <>
                    <Heading
                        title="What people said about the slides"
                        lede="Thumbs up and down on whether a slide was clear, and the comments and questions people wrote under it. The slide with the latest feedback comes first."
                    />
                    <FeedbackView />
                </>
            ),
        },
        {
            title: 'Running a practice',
            part: 2,
            content: () => (
                <>
                    <Heading kicker="For trainers" title="Running a practice after a session" />
                    <ol className="takeaways">
                        <li>
                            Pick a session code for the workshop, such as <code>MW-2026-11</code>: letters, digits and hyphens.
                        </li>
                        <li>
                            Share the link with the code in it, so nobody has to type it:{' '}
                            <a href={`${PRACTICE}?session=MW-2026-11`}><code>…/session-1-practice/?session=MW-2026-11</code></a>.
                        </li>
                        <li>
                            Ask people to answer on their own, without looking things up. Their first pick is what tells us most.
                        </li>
                        <li>
                            Afterwards, open the results here and filter on the code. Start the next session with the question most people
                            got wrong.
                        </li>
                    </ol>
                    <p className="note">
                        Answers are anonymous: a random number per browser, the session code, and the picks. They are saved by the answers
                        service on the hosted site, so practice links on other hosts do not save anything.
                    </p>
                </>
            ),
        },
    ],
};
