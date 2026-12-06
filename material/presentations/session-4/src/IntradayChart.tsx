import './intraday.css';
import { i18n, N_ } from '@learning-material/deck';
import intraday from './data/intraday.json';

// One week of hourly ERA5-Land values for one grid cell, with Open Geo Service's daily mean, lowest and highest (UTC
// days), read with its own plugins (scripts/intraday.py in the Laos instance; `custom-data` in presentation.yaml).
// Two panels, each with its own axis: temperature and relative humidity.

type Hour = { time: string; temperature: number; humidity: number };
type Day = {
    day: string;
    temperature_mean: number;
    temperature_min: number;
    temperature_max: number;
    humidity_mean: number;
    humidity_min: number;
    humidity_max: number;
};

const HOURS = intraday.hourly as Hour[];
const DAYS = intraday.daily as Day[];

const WIDTH = 1100;
const LEFT = 64;
const RIGHT = 12;
const PANEL = 130;
const TOP = 12;
/** Room under a panel: the day labels go under each panel. */
const BOTTOM = 32;
const START = Date.parse(`${intraday.start}T00:00:00Z`);
const SPAN = Date.parse(`${intraday.end}T00:00:00Z`) - START;

const xOf = (time: string) => LEFT + ((Date.parse(`${time}:00:00Z`) - START) / SPAN) * (WIDTH - LEFT - RIGHT);
const dayX = (day: string, offset: number) => LEFT + ((Date.parse(`${day}T00:00:00Z`) - START) / SPAN + offset) * (WIDTH - LEFT - RIGHT);
const DAY_WIDTH = (WIDTH - LEFT - RIGHT) / DAYS.length;
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const scale = (min: number, max: number) => (value: number) => TOP + PANEL - ((value - min) / (max - min)) * PANEL;

/** Gridlines and labels for one panel's axis. */
const Axis = ({ ticks, y, unit }: { ticks: number[]; y: (v: number) => number; unit: string }) => (
    <g className="intraday-axis">
        {ticks.map(tick => (
            <g key={tick}>
                <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick)} y2={y(tick)} />
                <text x={LEFT - 10} y={y(tick)} dy="0.35em" textAnchor="end">{tick}{unit}</text>
            </g>
        ))}
    </g>
);

const DayLabels = () => (
    <g className="intraday-axis">
        {DAYS.map(day => (
            <text key={day.day} x={dayX(day.day, 0.5 / DAYS.length)} y={TOP + PANEL + 24} textAnchor="middle">{dayLabel(day.day)}</text>
        ))}
    </g>
);

/** Hourly line over each day's band from lowest to highest, with the daily mean across the day. */
const BandPanel = ({ variable, min, max, ticks, unit }: { variable: 'temperature' | 'humidity'; min: number; max: number; ticks: number[]; unit: string }) => {
    const y = scale(min, max);
    const line = HOURS.map((hour, index) => `${index ? 'L' : 'M'}${xOf(hour.time).toFixed(1)},${y(hour[variable]).toFixed(1)}`).join('');
    return (
        <svg viewBox={`0 0 ${WIDTH} ${TOP + PANEL + BOTTOM}`} className="intraday-panel" role="img" aria-label={variable === 'temperature' ? i18n.t('Hourly temperature with the daily mean, lowest and highest') : i18n.t('Hourly humidity with the daily mean, lowest and highest')} preserveAspectRatio="xMidYMid meet">
            <Axis ticks={ticks} y={y} unit={unit} />
            {DAYS.map(day => {
                const x = dayX(day.day, 0);
                const low = day[`${variable}_min`];
                const high = day[`${variable}_max`];
                const mean = day[`${variable}_mean`];
                return (
                    <g key={day.day}>
                        <rect className="intraday-band" x={x + 1} width={DAY_WIDTH - 2} y={y(high)} height={y(low) - y(high)} rx={4} />
                        <line className="intraday-mean" x1={x + 1} x2={x + DAY_WIDTH - 1} y1={y(mean)} y2={y(mean)} />
                        <rect className="intraday-hit" x={x} width={DAY_WIDTH} y={TOP} height={PANEL}>
                            <title>{i18n.t('{{day}}: mean {{mean}}{{unit}}, lowest {{low}}{{unit}}, highest {{high}}{{unit}}', { day: dayLabel(day.day), mean, low, high, unit })}</title>
                        </rect>
                    </g>
                );
            })}
            <path className="intraday-hourly" d={line} />
            <DayLabels />
        </svg>
    );
};

const PANELS = [
    { title: N_('Temperature'), chart: <BandPanel variable="temperature" min={20} max={40} ticks={[20, 30, 40]} unit="°C" /> },
    { title: N_('Relative humidity'), chart: <BandPanel variable="humidity" min={0} max={100} ticks={[0, 50, 100]} unit="%" /> },
];

/** The two panels: those up to `step` show, so step 1 shows both. */
export const IntradayChart = ({ step }: { step: number }) => (
    <div className="intraday">
        <p className="intraday-legend">
            <span><i className="intraday-key intraday-key-hourly" />{i18n.t('each hour')}</span>
            <span><i className="intraday-key intraday-key-mean" />{i18n.t('daily mean')}</span>
            <span><i className="intraday-key intraday-key-band" />{i18n.t('daily lowest to highest')}</span>
        </p>
        {PANELS.map((panel, index) => (
            <figure key={panel.title} className={index > step ? 'intraday-figure reveal-hidden' : 'intraday-figure'} aria-hidden={index > step || undefined}>
                <figcaption>{i18n.t(panel.title)}</figcaption>
                {panel.chart}
            </figure>
        ))}
    </div>
);

export const INTRADAY_CELL = intraday.cell;
