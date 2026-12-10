import './crpsToKnow.css';
import { Goals, Heading, i18n, N_, Note, rich, type Slide } from '@learning-material/deck';

// What we mean by selection bias, before the slides that estimate it. The team's terminology does not have the term
// yet (2026-11-25): this is the definition proposed for it, written out here because Ivar asked for it on the slide.
// When the term is in terminology.yaml (dhis2-chap/user-stories), make this slide say the same. Session 5 and its
// introduction take it into their recap, so it ends on the definition, not on a question that leads to the next slide.

const TITLE = N_('What we mean by selection bias');
const POINTS = [
    N_('<strong>The best model is partly good and partly lucky.</strong> The luck does not carry over to new data.'),
    N_('<strong>Larger the more models you compare.</strong>'),
    N_('<strong>Larger the closer the models are in how good they really are.</strong> Then luck decides which one is best.'),
    N_('<strong>Larger the less data the evaluation has.</strong>'),
];

export const selectionBiasDefinition: Slide = {
    title: TITLE,
    part: 1,
    steps: POINTS.length,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('How much better the model you picked looks in an evaluation than it can be expected to do on new data.')} />
            <Goals step={step} items={POINTS.map(point => rich(i18n.t(point)))} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Note>{i18n.t('Not the same as selection bias in epidemiology, where the people in a study are not representative of the population.')}</Note>
            </div>
        </>
    ),
};
