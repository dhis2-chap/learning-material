import './forecastByWeek.css';
import { useMemo, useState } from 'react';
import { Note } from '@learning-material/deck';
import { chap } from '../chap-data';
import { cases, forecastByPeriod, periodName, periodTick, periodWord, type PeriodForecast } from '../forecast';

// The forecast saved with this presentation (chap.data.forecast: the prediction setup's latest forecast for one
// province, simulated cases), drawn as one column per period ahead: the 80% band, the 50% band inside it and the
// median. Click a column to read that period. `focus` picks the text beside the plot: what the bands of one period
// say ('values'), or that period next to the first one ('horizon').

const WIDTH = 760;
const HEIGHT = 400;
const PAD = { top: 16, right: 12, bottom: 64, left: 64 };

const Chart = ({ rows, selected, onSelect, unit }: { rows: PeriodForecast[]; selected: number; onSelect: (index: number) => void; unit: string }) => {
    const top = Math.max(...rows.map(row => row.high80)) * 1.08 || 1;
    const plotWidth = WIDTH - PAD.left - PAD.right;
    const plotHeight = HEIGHT - PAD.top - PAD.bottom;
    const column = plotWidth / rows.length;
    const y = (value: number) => PAD.top + plotHeight * (1 - value / top);
    const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(size => top / size <= 5) ?? Math.ceil(top / 5);
    const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, index) => index * step);
    return (
        <svg className="by-week-chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={`The forecast, one column per ${unit} ahead`}>
            {ticks.map(tick => (
                <g key={tick}>
                    <line className="by-week-grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
                    <text className="by-week-tick" x={PAD.left - 10} y={y(tick) + 6} textAnchor="end">{tick}</text>
                </g>
            ))}
            <text className="by-week-axis" transform={`translate(18 ${PAD.top + plotHeight / 2}) rotate(-90)`} textAnchor="middle">Cases</text>
            {rows.map((row, index) => {
                const x = PAD.left + column * index;
                const inset = column * 0.18;
                const on = index === selected;
                return (
                    <g
                        key={row.period}
                        className={on ? 'by-week-column by-week-column-on' : 'by-week-column'}
                        role="button"
                        tabIndex={0}
                        aria-pressed={on}
                        aria-label={`${row.ahead} ${unit}${row.ahead === 1 ? '' : 's'} ahead, ${periodName(row.period)}`}
                        onClick={() => onSelect(index)}
                        onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                onSelect(index);
                            }
                        }}
                    >
                        <rect className="by-week-hit" x={x} y={PAD.top} width={column} height={plotHeight + PAD.bottom} />
                        <rect className="by-week-80" x={x + inset} y={y(row.high80)} width={column - 2 * inset} height={Math.max(2, y(row.low80) - y(row.high80))} rx={4} />
                        <rect className="by-week-50" x={x + inset} y={y(row.high50)} width={column - 2 * inset} height={Math.max(2, y(row.low50) - y(row.high50))} rx={3} />
                        <line className="by-week-median" x1={x + inset - 4} x2={x + column - inset + 4} y1={y(row.median)} y2={y(row.median)} />
                        <text className="by-week-label" x={x + column / 2} y={HEIGHT - PAD.bottom + 26} textAnchor="middle">{row.ahead}</text>
                        <text className="by-week-sublabel" x={x + column / 2} y={HEIGHT - PAD.bottom + 50} textAnchor="middle">{periodTick(row.period)}</text>
                    </g>
                );
            })}
        </svg>
    );
};

const ahead = (row: PeriodForecast, unit: string) => `${row.ahead} ${unit}${row.ahead === 1 ? '' : 's'} ahead`;

const Values = ({ row, unit }: { row: PeriodForecast; unit: string }) => (
    <div className="by-week-text">
        <h3>{periodName(row.period).replace(/^./, char => char.toUpperCase())}: {ahead(row, unit)}</h3>
        <p><span className="by-week-key by-week-key-median" /> <strong>Median: {cases(row.median)} cases.</strong> Half of the possible values are below it, half above.</p>
        <p><span className="by-week-key by-week-key-50" /> <strong>50% band: {cases(row.low50)} to {cases(row.high50)}.</strong> Half of the possible values are in here.</p>
        <p><span className="by-week-key by-week-key-80" /> <strong>80% band: {cases(row.low80)} to {cases(row.high80)}.</strong> 8 of every 10 possible values are in here.</p>
        <p>1 in 10 possible values is above {cases(row.high80)}{row.low80 > 0 ? `, and 1 in 10 below ${cases(row.low80)}` : ''}.</p>
    </div>
);

const Horizon = ({ row, first, unit }: { row: PeriodForecast; first: PeriodForecast; unit: string }) => (
    <div className="by-week-text">
        <h3>{ahead(row, unit).replace(/^./, char => char.toUpperCase())}: {periodName(row.period)}</h3>
        <p><strong>Median: {cases(row.median)} cases.</strong></p>
        <p><strong>80% band: {cases(row.low80)} to {cases(row.high80)}</strong>, {cases(row.high80 - row.low80)} cases wide.</p>
        {row !== first && (
            <p className="by-week-compare">
                1 {unit} ahead: median {cases(first.median)}, 80% band {cases(first.low80)} to {cases(first.high80)}, {cases(first.high80 - first.low80)} cases wide.
            </p>
        )}
    </div>
);

export const ForecastByWeek = ({ focus }: { focus: 'values' | 'horizon' }) => {
    const rows = useMemo(() => forecastByPeriod(chap.data.forecast.entries), []);
    const [selected, setSelected] = useState(focus === 'horizon' ? Math.max(0, rows.length - 1) : 0);
    const unit = periodWord(rows[0]?.period);
    if (!rows.length) return <Note>The forecast saved with this presentation has no values to show.</Note>;
    const row = rows[Math.min(selected, rows.length - 1)];
    return (
        <>
            <div className="by-week">
                <div>
                    <Chart rows={rows} selected={selected} onSelect={setSelected} unit={unit} />
                    <p className="by-week-caption">{unit === 'period' ? 'Periods' : `${unit.replace(/^./, char => char.toUpperCase())}s`} ahead. Click a column.</p>
                </div>
                {focus === 'values' ? <Values row={row} unit={unit} /> : <Horizon row={row} first={rows[0]} unit={unit} />}
            </div>
            <Note>
                The latest forecast saved from Chap for one province. The case numbers are simulated.
            </Note>
        </>
    );
};
