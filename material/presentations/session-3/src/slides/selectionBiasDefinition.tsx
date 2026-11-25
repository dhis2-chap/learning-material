import './crpsToKnow.css';
import { Callout, Goals, Heading, Note, type Slide } from '@learning-material/deck';

// What we mean by selection bias, before the slides that estimate it. The team's terminology does not have the term
// yet (2026-11-25): this is the definition proposed for it, written out here because Ivar asked for it on the slide.
// When the term is in terminology.yaml (dhis2-chap/user-stories), make this slide say the same.

const TITLE = 'Selection bias in model evaluation';
const POINTS = [
    <><strong>The best model is partly good and partly lucky.</strong> The luck does not carry over to new data.</>,
    <><strong>Larger the more models you compare.</strong></>,
    <><strong>Larger the closer the models are in how good they really are.</strong> Then luck decides which one is best.</>,
    <><strong>Larger the less data the evaluation has.</strong></>,
];

export const selectionBiasDefinition: Slide = {
    title: TITLE,
    part: 1,
    steps: POINTS.length + 1,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} lede="How much better the model you picked looks in an evaluation than it can be expected to do on new data." />
            <Goals step={step} items={POINTS} />
            <div className={step < POINTS.length ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length || undefined}>
                <Note>Not the same as selection bias in epidemiology, where the people in a study are not representative of the population.</Note>
            </div>
            <div className={step < POINTS.length + 1 ? 'crps-know-callout reveal-hidden' : 'crps-know-callout'} aria-hidden={step < POINTS.length + 1 || undefined}>
                <Callout>
                    <p>How can we estimate the selection bias?</p>
                </Callout>
            </div>
        </>
    ),
};
