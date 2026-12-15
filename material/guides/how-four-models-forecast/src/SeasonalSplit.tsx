import { useState } from 'react';
import { i18n, N_, Note } from '@learning-material/deck';
import { useCaseSeries, useDataset } from '@learning-material/data';
import { seasonLength, splitSeason, type SeasonalSplit as Split } from './decompose';
import './how-four-models-forecast.css';

const VIEWS: { key: keyof Split; label: string }[] = [
    { key: 'logged', label: N_('Cases') },
    { key: 'seasonal', label: N_('Seasonal pattern') },
    { key: 'rest', label: N_('The rest') },
];

const CHART = { width: 1100, height: 320, left: 64, right: 16, top: 16, bottom: 44 };

/** Ticks at whole or half numbers, at most about six of them. */
const ticks = (min: number, max: number) => {
    const step = [0.25, 0.5, 1, 2, 5].find(size => (max - min) / size <= 6) ?? 10;
    const first = Math.ceil(min / step) * step;
    return Array.from({ length: Math.floor((max - first) / step) + 1 }, (_, index) => first + index * step);
};

/**
 * The current case series split into a seasonal pattern and the rest, one of the three at a time, all on the scale
 * the models work on. Works for weekly and monthly data with at least two years of values.
 */
export const SeasonalSplit = () => {
    const [view, setView] = useState<keyof Split>('logged');
    const dataset = useDataset();
    const series = useCaseSeries();
    const season = seasonLength(dataset.periodType);
    const split = season ? splitSeason(series.cases.map(({ value }) => value), season) : undefined;

    if (!season) return <Note>{i18n.t('This view needs weekly or monthly data; {{dataset}} has other periods.', { dataset: dataset.name })}</Note>;
    if (!split) return <Note>{i18n.t('This view needs at least two years of values. Pick another location or dataset.')}</Note>;

    const values = split[view];
    // One scale for cases and the rest, so the level can be compared; the pattern is drawn around zero.
    const scaled = view === 'seasonal' ? split.seasonal : [...split.logged, ...split.rest];
    const min = Math.min(0, ...scaled);
    const max = Math.max(...scaled);
    const plotWidth = CHART.width - CHART.left - CHART.right;
    const plotHeight = CHART.height - CHART.top - CHART.bottom;
    const x = (index: number) => CHART.left + (index / (values.length - 1)) * plotWidth;
    const y = (value: number) => CHART.top + (1 - (value - min) / (max - min || 1)) * plotHeight;
    const years = series.cases
        .map(({ period }, index) => ({ year: period.slice(0, 4), index }))
        .filter(({ year }, index, all) => index === 0 || year !== all[index - 1].year);
    const label = i18n.t(VIEWS.find(({ key }) => key === view)!.label);

    return (
        <div className="hfm-split">
            <div className="segmented" role="group" aria-label={i18n.t('What the chart shows')}>
                {VIEWS.map(({ key, label: name }) => (
                    <button key={key} type="button" className={key === view ? 'segment segment-on' : 'segment'} aria-pressed={key === view} onClick={() => setView(key)}>
                        {i18n.t(name)}
                    </button>
                ))}
            </div>
            <svg className="hfm-chart" viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label={i18n.t('{{view}} over time, on the scale of log(1 + cases)', { view: label })}>
                {ticks(min, max).map(tick => (
                    <g key={tick}>
                        <line className={tick === 0 ? 'hfm-axis' : 'hfm-grid'} x1={CHART.left} x2={CHART.width - CHART.right} y1={y(tick)} y2={y(tick)} />
                        <text className="hfm-tick" x={CHART.left - 10} y={y(tick)} textAnchor="end" dominantBaseline="middle">{tick}</text>
                    </g>
                ))}
                {years.map(({ year, index }) => (
                    <text key={year} className="hfm-tick" x={x(index)} y={CHART.height - 14} textAnchor="start">{year}</text>
                ))}
                <polyline className={`hfm-line hfm-line-${view}`} points={values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')} />
            </svg>
        </div>
    );
};
