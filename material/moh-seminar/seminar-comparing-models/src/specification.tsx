import './specification.css';
import { Callout, Heading, Points, type Slide } from '@learning-material/deck';
import { chap } from './chap-data';

// The evaluation specification, in two slides: what it holds, and what it gives. In chap-core it is
// `BacktestSpecification` (chap_core/database/tables.py): a dataset, the target column and every field of
// `BacktestParams` (chap_core/api_types.py: n_periods, n_splits, stride, n_retrain, future_weather_provider). Rows are
// unique on all of them and never change, "so two backtests pointing at the same row are comparable by construction".
// `POST /v1/analytics/create-backtests` ("Run several configured models under one evaluation specification") runs a
// set of configured models under one, and the baselines are queued once per specification
// (chap_core/rest_api/baseline_runs.py). The slides give no default values: they depend on the period type and on
// the installation's settings.

/** Classes and aria for a part of the slide that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

const HOLDS: { title: string; what: string }[] = [
    { title: 'The dataset', what: 'The same places and the same periods for every model.' },
    { title: 'What is forecast', what: 'For example the disease cases.' },
    { title: 'The split points', what: 'How many there are, and how far apart.' },
    { title: 'How far ahead', what: 'The number of periods each forecast covers.' },
    { title: 'How often the model is trained', what: 'Once, or again at later split points.' },
    { title: 'The weather after each split point', what: 'Where the model gets the weather for the periods it forecasts.' },
];

const HOLDS_TITLE = 'What an evaluation specification holds';

export const specificationHolds: Slide = {
    title: HOLDS_TITLE,
    part: 1,
    steps: HOLDS.length,
    content: ({ step }) => (
        <>
            <Heading title={HOLDS_TITLE} lede="Everything that decides what a model is scored on, apart from the model itself." />
            <div className="spec-tiles">
                {HOLDS.map((item, index) => (
                    <div key={item.title} {...reveal('spec-tile', index > step)}>
                        <h3>{item.title}</h3>
                        <p>{item.what}</p>
                    </div>
                ))}
            </div>
            <div {...reveal('spec-callout', step < HOLDS.length)}>
                <Callout>Change any one of these, and you have another evaluation specification.</Callout>
            </div>
        </>
    ),
};

/** `configurable_baseline_model:baseline` gives the same samples as Chap's built-in seasonal shift persistence. */
const BASELINE = 'configurable_baseline_model:baseline';
const scored = chap.data.models.flatMap(item => (item.crps === null ? [] : [{ ...item, crps: item.crps }]));
/** The saved backtests are comparable only if they have the same number of split points; the slide says which it is. */
const splits = [...new Set(scored.map(item => item.splits))];

const GIVES = [
    <><strong>Scores can only be compared within one evaluation specification.</strong> The same data, the same split points and the same number of periods ahead for every model.</>,
    <><strong>Chap can evaluate several configured models together,</strong> all under one specification.</>,
    <><strong>Chap runs the baseline models itself,</strong> once for each specification, so they are always there to compare with.</>,
    <><strong>A score from another specification does not belong in the table.</strong> An easier year or a shorter forecast gives a better score to any model.</>,
];

const GIVES_TITLE = 'Compare models only under the same evaluation specification';

const SavedBacktests = () => (
    <table className="spec-table">
        <thead>
            <tr><th scope="col">Configured model</th><th scope="col">Split points</th><th scope="col">CRPS</th></tr>
        </thead>
        <tbody>
            {scored.map(item => (
                <tr key={item.id}>
                    <td>{item.model === BASELINE ? 'Baseline model (seasonal shift persistence)' : <code>{item.model}</code>}</td>
                    <td>{item.splits ?? ''}</td>
                    <td>{item.crps.toFixed(1)}</td>
                </tr>
            ))}
        </tbody>
        <caption className="muted">
            {scored.length} backtests on Chap, on one dataset
            {splits.length === 1 && splits[0] !== null ? `, each with ${splits[0]} split points` : ''}. Before comparing, check that the rest of their evaluation specification is the same too. The cases are simulated.
        </caption>
    </table>
);

export const specificationGives: Slide = {
    title: GIVES_TITLE,
    part: 1,
    steps: GIVES.length - 1,
    content: ({ step }) => (
        <>
            <Heading title={GIVES_TITLE} />
            <div className="spec-layout">
                <Points step={step} items={GIVES} />
                <SavedBacktests />
            </div>
        </>
    ),
};
