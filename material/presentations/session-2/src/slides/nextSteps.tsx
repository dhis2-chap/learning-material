import { Discussion, Heading, type Slide } from '@learning-material/deck';

// The last slide: two things to talk about, then what to do before next week. The session says at the start that
// some of its ideas are hard the first time, so it ends by sending people to the practice set and back to the slides.

const PRACTICE = '../session-2-practice/';
const SERIES = '../../series/autumn-2026-webinars/';

export const nextSteps: Slide = {
    title: 'Discuss and next steps',
    part: 2,
    content: () => (
        <>
            <Heading kicker="Your turn" title="Discuss" />
            <Discussion
                items={[
                    'Think of the last time your team chose between models. How many did you try before you settled on one?',
                    'When would you choose the baseline model over a model with a better score?',
                ]}
            />
            <div className="next">
                <p>
                    <strong>Practise on your own:</strong> the <a href={PRACTICE}>Session 2 practice</a> has slides from today to look at
                    again, with questions about each. It takes about 40 minutes.
                </p>
                <p>
                    <strong>Go back to the slides:</strong> some of today’s ideas are hard the first time. The slides stay on the{' '}
                    <a href={SERIES}>web page of the webinar series</a>: step through the ones you were unsure about.
                </p>
                <p>
                    <strong>Next week:</strong> how much to trust an evaluation, and what you can do about it.
                </p>
            </div>
        </>
    ),
};
