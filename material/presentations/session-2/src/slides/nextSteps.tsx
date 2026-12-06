import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';

// The last slide: what to do before next week. The session says at the start that some of its ideas are hard the
// first time, so it ends by sending people to the practice set and back to the slides.

const PRACTICE = '../session-2-practice/';
const SERIES = '../../series/autumn-2026-webinars/';

export const nextSteps: Slide = {
    title: N_('Next steps'),
    part: 2,
    content: () => (
        <>
            <Heading title={i18n.t('Next steps')} />
            <div className="next">
                <p>
                    {rich(
                        i18n.t('<strong>Practise on your own:</strong> the <link>Session 2 practice</link> has slides from today to look at again, with questions about each. It takes about 40 minutes.'),
                        { link: <a href={PRACTICE} /> },
                    )}
                </p>
                <p>
                    {rich(
                        i18n.t('<strong>Go back to the slides:</strong> some of today’s ideas are hard the first time. The slides stay on the <link>web page of the webinar series</link>: step through the ones you were unsure about.'),
                        { link: <a href={SERIES} /> },
                    )}
                </p>
                <p>
                    {rich(i18n.t('<strong>Next week:</strong> how much to trust an evaluation, and what you can do about it.'))}
                </p>
            </div>
        </>
    ),
};
