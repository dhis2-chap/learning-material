import './dataLeakage.css';
import { Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';

// Data leakage as a picture, for the participants who asked for it to be explained better after Session 1. A schematic
// of weeks, not data: first a backtest (training data ends where the forecast weeks start), then the same weeks with
// the training data reaching into the forecast weeks. Colours follow Session 1's BacktestTimeline.

const TRAINING_WEEKS = 10;
const FORECAST_WEEKS = 4;
/** How many of the forecast weeks are also in the training data in the second row. */
const LEAKED_WEEKS = 2;
const WEEKS = Array.from({ length: TRAINING_WEEKS + FORECAST_WEEKS }, (_, index) => index + 1);

/** Classes and aria for a part of the picture that is not revealed yet: it keeps its space, so nothing jumps. */
const reveal = (className: string, hide: boolean) => ({
    className: hide ? `${className} reveal-hidden` : className,
    'aria-hidden': hide || undefined,
});

/** A bar over or under the week cells, from week `from` (1-based) and `span` weeks long. */
const span = (from: number, length: number) => ({ gridColumn: `${from + 1} / span ${length}` });

const Row = ({ title, caption, leaked, hide }: { title: string; caption: string; leaked: number; hide: boolean }) => (
    <div {...reveal(leaked ? 'leakage-row leakage-row-leak' : 'leakage-row', hide)}>
        <div className="leakage-row-title">
            <strong>{title}</strong>
            <span>{caption}</span>
        </div>
        <span className="leakage-bar leakage-bar-training" style={span(1, TRAINING_WEEKS)}>{i18n.t('Training data')}</span>
        {leaked > 0 && <span className="leakage-bar leakage-bar-leaked" style={span(TRAINING_WEEKS + 1, leaked)}>{i18n.t('leaked')}</span>}
        {WEEKS.map(week => {
            const kind = week <= TRAINING_WEEKS ? 'before' : week <= TRAINING_WEEKS + leaked ? 'forecast leakage-week-leaked' : 'forecast';
            return <span key={week} className={`leakage-week leakage-week-${kind}`} style={span(week, 1)}>{week}</span>;
        })}
        <span className="leakage-bar leakage-bar-forecast" style={span(TRAINING_WEEKS + 1, FORECAST_WEEKS)}>{i18n.t('The weeks the model forecasts')}</span>
    </div>
);

const LeakagePicture = ({ step }: { step: number }) => (
    <div className="leakage">
        <Row title={i18n.t('A backtest')} caption={i18n.t('The model sees only the weeks before.')} leaked={0} hide={false} />
        <Row title={i18n.t('With data leakage')} caption={i18n.t('The model has seen the answers.')} leaked={LEAKED_WEEKS} hide={step < 1} />
    </div>
);

export const dataLeakage: Slide = {
    title: N_('Data leakage'),
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Data leakage')} lede={i18n.t('A model may only train on data from before the weeks it forecasts.')} />
            <LeakagePicture step={step} />
            <Points step={step} items={[
                rich(i18n.t('<strong>A backtest:</strong> the model trains on the weeks before. Its forecast is compared with what was reported.')),
                rich(i18n.t('<strong>Data leakage:</strong> the forecast weeks are also in the training data. The score looks better than the model is.')),
                rich(i18n.t('<strong>How it happens:</strong> for example, a model is trained on the whole dataset, then tested on its last weeks.')),
            ]} />
        </>
    ),
};
