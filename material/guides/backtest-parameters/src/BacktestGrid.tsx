import './backtest-parameters.css';
import { useState } from 'react';
import { i18n } from '@learning-material/deck';
import { layoutBacktest, type BacktestParameters } from './splits';

// The backtest as a grid: one column a month, one row a split. On each row: the months the model may read, the months
// it forecasts, and the months still hidden from it. Laid out as chap-core lays out the splits (splits.ts). It shows
// months only, no case numbers, so it needs no data: January 2024 to November 2026.

const LAST = { year: 2026, month: 11 };
const COUNT = 35;
const MONTHS = Array.from({ length: COUNT }, (_, index) => {
    const offset = LAST.month - 1 - (COUNT - 1 - index);
    const year = LAST.year + Math.floor(offset / 12);
    const month = ((offset % 12) + 12) % 12;
    return new Date(Date.UTC(year, month, 1));
});

const monthName = (date: Date, style: 'narrow' | 'short') =>
    new Intl.DateTimeFormat(i18n.language || 'en', { month: style, year: style === 'short' ? 'numeric' : undefined, timeZone: 'UTC' }).format(date);

/** A labelled range input, large enough to read on a shared screen. */
const Slider = ({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) => (
    <label className="bp-slider">
        <span>{label}</span>
        <input type="range" min={min} max={max} step={1} value={value} onChange={event => onChange(Number(event.target.value))} />
        <strong>{value}</strong>
    </label>
);

/** Which sliders to show: all four, none, or only the ones named. */
type Controls = boolean | (keyof BacktestParameters)[];

export const BacktestGrid = ({ initial, controls = true }: { initial: BacktestParameters; controls?: Controls }) => {
    const shows = (key: keyof BacktestParameters) => controls === true || (Array.isArray(controls) && controls.includes(key));
    const [values, setValues] = useState(initial);
    const set = (key: keyof BacktestParameters) => (value: number) => setValues(current => {
        const next = { ...current, [key]: value };
        return { ...next, nRetrain: Math.min(next.nRetrain, next.nSplits) };
    });
    const layout = layoutBacktest(COUNT, values);
    // Where the model is trained matters only once there is a choice about it.
    const showTrains = shows('nRetrain') || values.nRetrain > 1;

    return (
        <div className="bp">
            {controls !== false && (
                <div className={Array.isArray(controls) && controls.length === 1 ? 'bp-controls bp-controls-one' : 'bp-controls'}>
                    {shows('nPeriods') && <Slider label={i18n.t('Forecast periods')} value={values.nPeriods} min={1} max={6} onChange={set('nPeriods')} />}
                    {shows('nSplits') && <Slider label={i18n.t('Number of splits')} value={values.nSplits} min={1} max={10} onChange={set('nSplits')} />}
                    {shows('stride') && <Slider label={i18n.t('Step between splits')} value={values.stride} min={1} max={6} onChange={set('stride')} />}
                    {shows('nRetrain') && <Slider label={i18n.t('Number of training runs')} value={values.nRetrain} min={1} max={values.nSplits} onChange={set('nRetrain')} />}
                </div>
            )}
            <div className="bp-grid" style={{ gridTemplateColumns: `minmax(130px, max-content) repeat(${COUNT}, minmax(0, 1fr))` }}>
                <span />
                {MONTHS.map((date, index) => (
                    <span key={index} className="bp-year">{date.getUTCMonth() === 0 ? date.getUTCFullYear() : ''}</span>
                ))}
                <span />
                {MONTHS.map((date, index) => <span key={index} className="bp-month">{monthName(date, 'narrow')}</span>)}
                {layout?.splits.map((split, row) => (
                    <div key={row} className="bp-row">
                        <span className="bp-row-label">
                            {i18n.t('Split {{number}}', { number: row + 1 })}
                            {split.trains && showTrains && <span className="bp-trains" title={i18n.t('The model is trained here')}>{i18n.t('trains')}</span>}
                        </span>
                        {MONTHS.map((_, index) => (
                            <span key={index} className={index <= split.point ? 'bp-cell bp-read' : index <= split.last ? 'bp-cell bp-forecast' : 'bp-cell'} />
                        ))}
                    </div>
                ))}
            </div>
            <div className="bp-legend">
                <span><i className="bp-key bp-key-read" />{i18n.t('Months the model can read')}</span>
                <span><i className="bp-key bp-key-forecast" />{i18n.t('Months it forecasts')}</span>
                <span><i className="bp-key bp-key-hidden" />{i18n.t('Months hidden from it')}</span>
            </div>
            {layout ? (
                <ul className="bp-readout">
                    <li>{i18n.t('The model is first trained on {{count}} months, up to {{month}}.', {
                        count: layout.trainEnd + 1, month: monthName(MONTHS[layout.trainEnd], 'short'),
                    })}</li>
                    <li>{i18n.t('Chap scores {{count}} forecast months in each place: splits × forecast periods, {{splits}} × {{periods}}.', {
                        count: values.nSplits * values.nPeriods, splits: values.nSplits, periods: values.nPeriods,
                    })}</li>
                </ul>
            ) : (
                <p className="bp-no">{i18n.t('Three years of data is too short for these values.')}</p>
            )}
        </div>
    );
};
