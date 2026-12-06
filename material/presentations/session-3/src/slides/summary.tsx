import './crpsToKnow.css';
import { Callout, Goals, Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';

// The last slide before the feedback questions: what to remember from part 2. The recap in part 1 is not summed up
// again. The points are the ones the slides on selection bias and the best-practice path make.

const TITLE = N_('Summary');

const POINTS = [
    N_('<strong>The best of many models looks better in the evaluation than it is.</strong> It is partly good and partly lucky. That gap is the selection bias.'),
    N_('<strong>The selection bias is larger the more models you compare,</strong> the closer they are in how good they really are, and the less data the evaluation has.'),
    N_('<strong>It can be estimated from the evaluation you already have.</strong> The estimate is rough, and comes in a later version of Chap.'),
    N_('<strong>Subtract the selection bias, then check against the baseline model again.</strong> Is the model you picked still clearly better?'),
];

export const sessionSummary: Slide = {
    title: TITLE,
    part: 1,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} />
            <Goals step={step} items={POINTS.map(point => rich(i18n.t(point)))} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Callout>
                    <p>{rich(i18n.t('<strong>Take home:</strong> report the score you expect on new data, not the score on the evaluation.'))}</p>
                </Callout>
            </div>
        </>
    ),
};
