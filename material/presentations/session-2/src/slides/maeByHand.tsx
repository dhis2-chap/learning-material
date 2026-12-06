import './maeByHand.css';
import './logScale.css';
import { useMemo } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { ForecastChart } from './forecastChart';
import { bandsView } from './readingBands.data';
import { maeOfWeeks, type MaeRow } from './maeByHand.compute';

const TITLE = N_('Working out the MAE metric by hand');

const decimal = (value: number) => value.toFixed(1);
const count = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));

const RowsTable = ({ rows, step }: { rows: MaeRow[]; step: number }) => {
    const hidden = step < 2 ? 'reveal-hidden' : undefined;
    return (
        <table className="mae-table">
            <thead>
                <tr>
                    <th scope="col">{i18n.t('Week')}</th>
                    <th scope="col" className="num">{i18n.t('Median')}</th>
                    <th scope="col" className="num">{i18n.t('Reported')}</th>
                    <th scope="col" className={`num mae-error ${hidden ?? ''}`}>{i18n.t('How far off')}</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(row => (
                    <tr key={row.period}>
                        <th scope="row">{row.period}</th>
                        <td className="num">{decimal(row.middle)}</td>
                        <td className="num mae-reported">{count(row.reported)}</td>
                        <td className={`num mae-error ${hidden ?? ''}`} aria-hidden={step < 2 || undefined}>{decimal(row.error)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

// The 80% band is drawn first and taken away on the first click: the forecast has a band, and MAE does not look at it.
const MaeByHandSlide = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    const { rows, total, mae } = useMemo(() => maeOfWeeks(view.weeks), [view]);
    const errors = rows.map(row => decimal(row.error));
    const sum = errors.length > 4 ? `${errors.slice(0, 3).join(' + ')} + … + ${errors.at(-1)}` : errors.join(' + ');
    return (
        <>
            <Heading
                title={i18n.t(TITLE)}
                lede={i18n.t('MAE is the mean absolute error. The same forecast. Each week: how far was the median (blue) from what was reported (orange)?')}
            />
            <div className="mae-layout">
                <div>
                    <ForecastChart view={view} show={{ median: true, reported: true, wide: step < 1, errors: step >= 2 }} width={700} height={235} splitLabels={false} />
                    <p className="muted log-scale-legend">
                        <span className="log-scale-key log-scale-key-median" />{i18n.t('median')}
                        <span className="log-scale-key log-scale-key-reported" />{i18n.t('reported')}
                        <span className={step < 2 ? 'mae-legend-error reveal-hidden' : 'mae-legend-error'} aria-hidden={step < 2 || undefined}>
                            <span className="log-scale-key log-scale-key-error" />{i18n.t('how far off: the distance from the median to what was reported')}
                        </span>
                    </p>
                    <div className={step < 3 ? 'mae-result reveal-hidden' : 'mae-result'} aria-hidden={step < 3 || undefined}>
                        <div>
                            <span className="mae-value">{decimal(mae)}</span>
                            <span className="mae-label">{i18n.t('MAE: mean absolute error, in cases')}</span>
                        </div>
                        <div>
                            <p className="mae-sum">({sum}) ÷ {rows.length} = {decimal(total)} ÷ {rows.length} = <strong>{decimal(mae)}</strong></p>
                            <p>{rich(i18n.t('On average, the median was <strong>{{mae}} cases</strong> off. The band does not matter for MAE.', { mae: decimal(mae) }))}</p>
                        </div>
                    </div>
                </div>
                <RowsTable rows={rows} step={step} />
            </div>
        </>
    );
};

export const maeByHand: Slide = {
    title: TITLE,
    part: 0,
    steps: 3,
    content: ({ step }) => <MaeByHandSlide step={step} />,
};
