import './training.css';
import { Heading, Points, type Slide } from '@learning-material/deck';

// Training and predicting as two rows of one picture, then when Chap trains a model again. How Chap does it is read
// from chap-core: a forecast trains the configured model on the whole dataset and then predicts
// (`forecast_ahead` in chap_core/assessment/forecast.py); the climate for the periods ahead comes from a
// future-weather provider, `climatology` by default (chap_core/assessment/weather_providers/); a backtest trains
// once unless `n_retrain` is raised (`backtest` in chap_core/assessment/prediction_evaluator.py, `BacktestParamsBase`
// in chap_core/api_types.py).

interface Row {
    name: string;
    from: string;
    step: string;
    to: string;
}

const ROWS: Row[] = [
    {
        name: 'Training',
        from: 'Historical data: cases and covariates for every period up to now.',
        step: 'The configured model learns patterns from it, for example how cases follow the season or the rainfall.',
        to: 'A trained model.',
    },
    {
        name: 'Predicting',
        from: 'The data up to now, and the climate for the periods ahead.',
        step: 'The trained model works out what is likely to come next.',
        to: 'A forecast: possible values for each period ahead.',
    },
];

const hidden = (hide: boolean, className: string) => ({ className: hide ? `${className} reveal-hidden` : className, 'aria-hidden': hide || undefined });

export const trainingAndPredicting: Slide = {
    title: 'Training and predicting',
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title="Training and predicting" lede="Two different jobs. Training is done first, predicting uses what training gave." />
            <div className="train-predict">
                {ROWS.map((row, index) => (
                    <div key={row.name} {...hidden(index > step, 'train-predict-row')}>
                        <p className="train-predict-name">{row.name}</p>
                        <div className="flow">
                            <div className="flow-step"><p>{row.from}</p></div>
                            <span className="flow-arrow">→</span>
                            <div className="flow-step flow-step-rule"><p>{row.step}</p></div>
                            <span className="flow-arrow">→</span>
                            <div className="flow-step"><p><strong>{row.to}</strong></p></div>
                        </div>
                    </div>
                ))}
            </div>
            <p {...hidden(step < 2, 'note')}>
                The climate for the periods ahead is not known yet. For models that use climate, Chap fills it in: by default with what is usual
                for that time of year in each place.
            </p>
        </>
    ),
};

export const trainedAgain: Slide = {
    title: 'When a model is trained again',
    part: 0,
    steps: 3,
    content: ({ step }) => (
        <>
            <Heading title="When a model is trained again" lede="A trained model is tied to the data it learned from." />
            <Points
                step={step}
                items={[
                    <>
                        <strong>Every new forecast starts with training.</strong> When you ask Chap for a forecast, it trains the configured model on
                        all the data it has, then predicts. So the model has always learned from the latest data.
                    </>,
                    <>
                        <strong>A backtest trains once, unless you ask for more.</strong> The model is trained on the data before the first pretended
                        now-point. That one trained model then forecasts from every now-point.
                    </>,
                    <>
                        <strong>At each now-point it still gets the data up to that point.</strong> It forecasts from the newest numbers, but what it
                        has learned is from the first training.
                    </>,
                    <>
                        <strong>You can ask for more training runs</strong> in a backtest. Chap spreads them evenly over the now-points. That is
                        closer to real use, and takes longer.
                    </>,
                ]}
            />
        </>
    ),
};
