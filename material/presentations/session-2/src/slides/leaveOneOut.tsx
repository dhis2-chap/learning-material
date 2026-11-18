import './dataLeakage.css';
import './leaveOneOut.css';
import { Heading, Note, Points, type Slide } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT } from '@learning-material/data';
import { CapacitySlider } from '@learning-material/teaching';

// Leave-one-out cross-validation as a way data leakage happens, in two slides. First what it is, as a picture in the
// look of 'Data leakage'. Then, taken out of the session for now (`overfittingSlides` in slides.tsx), the 'Overfitting' slide's demo (Session 1's teaching model on its synthetic district,
// cleared as custom-data) with a number per year added to the model, and a switch: the model is tested on the first
// half of the district's outbreak year, and with the switch on it also trains on the second half, the months after.
// Those months tell it how high cases are that year, which a backtest cannot know.

const MONTHS = Array.from({ length: 14 }, (_, index) => index + 1);
/** The month left out in the picture. */
const LEFT_OUT = 9;
/** Past months the demo starts at: where the leak changes the score most. */
const DEMO_START = 9;
/** The district up to and with 2024, its outbreak year, so that the year the model is tested on is an unusual one. */
const OUTBREAK_YEAR_LAST = { ...SYNTHETIC_DISTRICT, cases: SYNTHETIC_DISTRICT.cases.filter(point => point.period < '202501') };

/** A bar over or under the month cells, from month `from` (1-based) and `length` months long. */
const span = (from: number, length: number) => ({ gridColumn: `${from + 1} / span ${length}` });

/** One round of leave-one-out: the months after the one left out are training data too. */
const LeaveOneOutPicture = () => (
    <div className="leakage">
        <div className="leakage-row leakage-row-leak">
            <div className="leakage-row-title">
                <strong>Leave-one-out</strong>
                <span>One round. The model has seen what came after.</span>
            </div>
            <span className="leakage-bar leakage-bar-training" style={span(1, LEFT_OUT - 1)}>Training data</span>
            <span className="leakage-bar leakage-bar-leaked" style={span(LEFT_OUT + 1, MONTHS.length - LEFT_OUT)}>Training data from after</span>
            {MONTHS.map(month => (
                <span key={month} className={`leakage-week leakage-week-${month === LEFT_OUT ? 'forecast' : 'before'}`} style={span(month, 1)}>{month}</span>
            ))}
            <span className="leakage-bar leakage-bar-forecast leave-one-out-left" style={span(LEFT_OUT - 1, 3)}>left out, then forecast</span>
        </div>
    </div>
);

export const leaveOneOut: Slide = {
    title: 'Leave-one-out cross-validation',
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading kicker="Recap" title="Leave-one-out cross-validation" lede="One way data leakage happens: a common way of testing a model that does not fit forecasting." />
            <LeaveOneOutPicture />
            <Points step={step} items={[
                <><strong>How it works:</strong> leave one month out, train on all the others, forecast the one left out. Repeat for every month.</>,
                <><strong>Why it leaks:</strong> the model has trained on the months after the one it forecasts. A real forecast never has those.</>,
                <><strong>What it does:</strong> the score looks better than the model is.</>,
            ]} />
        </>
    ),
};

export const leaveOneOutDemo: Slide = {
    title: 'Later months tell the model about the year',
    part: 0,
    content: () => (
        <>
            <Heading
                kicker="Demo"
                title="Later months tell the model about the year"
                lede="The model from the Overfitting slide, which now also learns one number per year: how high cases are that year. It is tested on half of an outbreak year. Switch to let it train on the months after, as leave-one-out does."
            />
            <CapacitySlider data={OUTBREAK_YEAR_LAST} initial={DEMO_START} futureSwitch yearEffect />
            <Note>A small model made for teaching, not one of Chap’s, on the synthetic {SYNTHETIC_DISTRICT.name}.</Note>
        </>
    ),
};
