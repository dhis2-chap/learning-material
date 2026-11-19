import { Heading, type Slide } from '@learning-material/deck';

// The last slide: what to do before next week. The session says at the start that some of its ideas are hard the
// first time, so it ends by sending people to the practice set and back to the slides.

const PRACTICE = '../session-2-practice/';
const SERIES = '../../series/autumn-2026-webinars/';

export const nextSteps: Slide = {
    title: 'Next steps',
    part: 2,
    content: () => (
        <>
            <Heading title="Next steps" />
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
