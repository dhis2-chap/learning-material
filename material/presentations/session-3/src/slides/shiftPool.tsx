import { Heading, type Slide } from '@learning-material/deck';
import { MeanPlot } from '@learning-material/session-2/model-pool';
import { SHIFT_POOL, signed1 } from './shiftPool.data';

// Session 2's "More models: the validation year and the next, on average", with the 20 shifted baseline models as the
// other models instead of real ones (see shiftPool.data.ts). Shown right after it.

const TITLE = 'More shifted baseline models: the validation year and the next, on average';
const { byN, firstYear, lastYear, yearPairs } = SHIFT_POOL;
const first = byN[0];
const last = byN[byN.length - 1];

const ShiftPoolMeans = ({ step }: { step: number }) => {
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="mp-means">
            <MeanPlot rows={byN} showValidation={step >= 1} range={[-0.01, 0.01]} ticks={[-0.01, -0.005, 0, 0.005, 0.01]} format={signed1}
                label="Thailand: the mean gain over the baseline model of the picked shifted baseline model, on the validation year and the next year, by number of models" />
            <div className="mp-means-text">
                <p>
                    <strong>The same experiment, with other models:</strong> the baseline model and 20 shifted baseline models, with every
                    forecast a fixed share higher or lower.
                </p>
                <p>
                    The pick is worse than the baseline model the next year, however many models: <strong>{signed1(last.mean.next)}</strong> with {last.n}.
                </p>
                <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    But on the validation year it looks better, and more so with more models: <strong>{signed1(first.mean.validation)}</strong> with {first.n},{' '}
                    <strong>{signed1(last.mean.validation)}</strong> with {last.n}.
                </p>
                <p className={`mp-note ${hidden(1) ?? ''}`} aria-hidden={step < 1 || undefined}>
                    Shaded: how much better the pick looks than it is. Thailand, {firstYear} to {lastYear}, {yearPairs} pairs of years, every set of models.
                </p>
            </div>
        </div>
    );
};

export const shiftPoolMeans: Slide = {
    title: TITLE,
    part: 1,
    steps: 1,
    content: ({ step }) => (
        <>
            <Heading title={TITLE} lede="Pick the best model on one year and score it on the next. The average gain over the seasonal shift persistence baseline." />
            <ShiftPoolMeans step={step} />
        </>
    ),
};
