import './rankingChecks.css';
import { useState } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { COUNTRIES, MODELS, results, type Country } from './validationResults.data';

// Part 4: two checks on a model ranking, from backtests of six models on monthly dengue cases per province in Laos,
// Vietnam and Thailand (validation-evaluation research results; see validationResults.data.ts). Models are ranked by
// CRPS on log values, one month ahead.

const percent = (share: number) => `${Math.round(share * 100)}%`;

const CountryTabs = ({ country, onChange }: { country: Country; onChange: (country: Country) => void }) => (
    <div className="rc-tabs" role="tablist">
        {COUNTRIES.map(item => (
            <button key={item.id} role="tab" aria-selected={country === item.id} className={country === item.id ? 'active' : ''} onClick={() => onChange(item.id)}>
                {i18n.t(item.name)}
            </button>
        ))}
    </div>
);

/** The country's name, translated. */
const countryName = (country: Country) => i18n.t(COUNTRIES.find(item => item.id === country)!.name);

/** Which model is best (rank 1) in each row of ranks; ties go to the first model in MODELS order. */
const bestOf = (ranks: Record<string, number>) => MODELS.reduce((best, model) => (ranks[model.id] < ranks[best.id] ? model : best), MODELS[0]);

const countBest = (rows: { ranks: Record<string, number> }[]) => {
    const counts = new Map(MODELS.map(model => [model.id, 0]));
    for (const row of rows) counts.set(bestOf(row.ranks).id, (counts.get(bestOf(row.ranks).id) ?? 0) + 1);
    return counts;
};

const GRID = { width: 660, label: 170, row: 26, top: 22 };

/** One column per year, one row per model, the model's rank that year in the cell; rank 1 filled. */
const RankGrid = ({ country }: { country: Country }) => {
    const years = results.years[country];
    const cell = (GRID.width - GRID.label) / years.length;
    const height = GRID.top + MODELS.length * GRID.row;
    const labelEvery = years.length > 14 ? 5 : 1;
    return (
        <svg className="rc-grid" viewBox={`0 0 ${GRID.width} ${height}`} role="img" aria-label={i18n.t('Rank of each model per year in {{country}}', { country: countryName(country) })}>
            {years.map((year, index) => (index % labelEvery === 0 || index === years.length - 1) && (
                <text key={year.year} x={GRID.label + cell * (index + 0.5)} y={14} textAnchor="middle" className="rc-axis">{year.year}</text>
            ))}
            {MODELS.map((model, row) => (
                <g key={model.id}>
                    <text x={GRID.label - 8} y={GRID.top + GRID.row * (row + 0.5) + 4} textAnchor="end" className={`rc-model${model.baseline ? ' rc-baseline' : ''}`}>{i18n.t(model.name)}</text>
                    {years.map((year, index) => {
                        const rank = year.ranks[model.id];
                        return (
                            <g key={year.year}>
                                <rect x={GRID.label + cell * index + 1} y={GRID.top + GRID.row * row + 1} width={cell - 2} height={GRID.row - 2} rx={3} className={`rc-cell rc-rank-${Math.round(rank)}`} />
                                {cell >= 18 && (
                                    <text x={GRID.label + cell * (index + 0.5)} y={GRID.top + GRID.row * (row + 0.5) + 4} textAnchor="middle" className={`rc-cell-text${rank === 1 ? ' rc-first' : ''}`}>{rank}</text>
                                )}
                                <title>{i18n.t('{{model}}, {{year}}: rank {{rank}} of {{models}}', { model: i18n.t(model.name), year: year.year, rank, models: MODELS.length })}</title>
                            </g>
                        );
                    })}
                </g>
            ))}
        </svg>
    );
};

/** How many provinces each model is best in, over all the years. */
const ProvinceBars = ({ country }: { country: Country }) => {
    const regions = results.regions[country];
    const counts = countBest(regions);
    return (
        <div className="rc-bars">
            {MODELS.map(model => {
                const count = counts.get(model.id) ?? 0;
                return (
                    <div key={model.id} className="rc-bar-row">
                        <span className={`rc-model${model.baseline ? ' rc-baseline' : ''}`}>{i18n.t(model.name)}</span>
                        <span className="rc-bar-track"><span className="rc-bar" style={{ width: `${(count / regions.length) * 100}%` }} /></span>
                        <span className="rc-bar-value">{i18n.t('{{best}} of {{provinces}}', { best: count, provinces: regions.length })}</span>
                    </div>
                );
            })}
        </div>
    );
};

const YearsAndRegions = ({ step }: { step: number }) => {
    const [country, setCountry] = useState<Country>('laos');
    const yearCounts = countBest(results.years[country]);
    const regionCounts = countBest(results.regions[country]);
    const top = MODELS.reduce((best, model) => ((yearCounts.get(model.id) ?? 0) > (yearCounts.get(best.id) ?? 0) ? model : best), MODELS[0]);
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <div className="rc-layout">
            <CountryTabs country={country} onChange={setCountry} />
            <div className="rc-panels">
                <div>
                    <h3>{i18n.t('Rank in each year')}</h3>
                    <RankGrid country={country} />
                </div>
                <div className={hidden(1)} aria-hidden={step < 1 || undefined}>
                    <h3>{i18n.t('Best in how many provinces')}</h3>
                    <ProvinceBars country={country} />
                </div>
            </div>
            <p className={`rc-summary ${hidden(1) ?? ''}`} aria-hidden={step < 1 || undefined}>
                {rich(i18n.t(
                    'In {{country}}, {{model}} is best in <strong>{{bestYears}} of {{years}} years</strong> and in <strong>{{bestProvinces}} of {{provinces}} provinces</strong>.',
                    {
                        country: countryName(country), model: i18n.t(top.name),
                        bestYears: yearCounts.get(top.id) ?? 0, years: results.years[country].length,
                        bestProvinces: regionCounts.get(top.id) ?? 0, provinces: results.regions[country].length,
                    },
                ))}
            </p>
            <p className={`rc-note ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                {i18n.t('Decide which years and provinces to check before you look at the results. Dropping the ones where your favourite does badly is cherry-picking.')}
            </p>
        </div>
    );
};

export const yearsAndRegions: Slide = {
    title: N_('Check by year and by region'),
    part: 3,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('Check by year and by region')} lede={i18n.t('A model that is best in most years and most provinces is more likely to be really better, not just lucky over the whole period.')} />
            <YearsAndRegions step={step} />
        </>
    ),
};

// --- How sure are we of a ranking? -------------------------------------------------------------------------------

const LINE = { width: 680, height: 300, left: 52, right: 96, top: 16, bottom: 44 };
const COUNTRY_COLORS: Record<Country, string> = { laos: '#2a78d6', vietnam: '#1baf7a', thailand: '#6250d6' };
const WINDOW_LABEL = (k: string) => (k === 'all' ? i18n.t('All') : k);

const HitRateChart = ({ shown }: { shown: Country[] }) => {
    const rows = results.rankingPrediction;
    const windows = [...new Set(rows.map(row => row.k))];
    const { width, height, left, right, top, bottom } = LINE;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const xOf = (index: number) => left + (index / (windows.length - 1)) * plotWidth;
    const yOf = (share: number) => top + plotHeight * (1 - share);
    const random = rows[0].random_hit;
    return (
        <svg className="rc-lines" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={i18n.t('How often the model ranked best on past months is the best over the next 12 months')}>
            {[0, 0.25, 0.5, 0.75, 1].map(share => (
                <g key={share}>
                    <line x1={left} x2={width - right} y1={yOf(share)} y2={yOf(share)} className="rc-gridline" />
                    <text x={left - 8} y={yOf(share) + 4} textAnchor="end" className="rc-axis">{percent(share)}</text>
                </g>
            ))}
            {windows.map((k, index) => (
                <text key={k} x={xOf(index)} y={height - bottom + 18} textAnchor="middle" className="rc-axis">{WINDOW_LABEL(k)}</text>
            ))}
            <text x={left + plotWidth / 2} y={height - 6} textAnchor="middle" className="rc-axis">{i18n.t('Months of results the pick is based on')}</text>
            <line x1={left} x2={width - right} y1={yOf(random)} y2={yOf(random)} className="rc-random" />
            <text x={width - right + 6} y={yOf(random) + 4} className="rc-axis">{i18n.t('At random')}</text>
            {COUNTRIES.filter(item => shown.includes(item.id)).map(item => {
                const own = windows.map(k => rows.find(row => row.comparison === item.id && row.k === k)!);
                const band = [...own.map((row, index) => `${xOf(index)},${yOf(row.hit_hi)}`), ...[...own].reverse().map((row, index) => `${xOf(own.length - 1 - index)},${yOf(row.hit_lo)}`)].join(' ');
                const last = own[own.length - 1];
                return (
                    <g key={item.id}>
                        <polygon points={band} fill={COUNTRY_COLORS[item.id]} opacity={0.12} />
                        <polyline points={own.map((row, index) => `${xOf(index)},${yOf(row.hit)}`).join(' ')} fill="none" stroke={COUNTRY_COLORS[item.id]} strokeWidth={2.5} />
                        {own.map((row, index) => (
                            <circle key={row.k} cx={xOf(index)} cy={yOf(row.hit)} r={4} fill={COUNTRY_COLORS[item.id]} stroke="#fff" strokeWidth={1.5}>
                                <title>{i18n.t('{{country}}, {{window}} months: best next year {{hit}} of the time (90% interval {{low}}–{{high}})', { country: i18n.t(item.name), window: WINDOW_LABEL(row.k), hit: percent(row.hit), low: percent(row.hit_lo), high: percent(row.hit_hi) })}</title>
                            </circle>
                        ))}
                        <text x={width - right + 6} y={yOf(last.hit) + 4} className="rc-line-label">{i18n.t(item.name)}</text>
                    </g>
                );
            })}
        </svg>
    );
};

const RankingCertainty = ({ step }: { step: number }) => {
    const rows = results.rankingPrediction;
    const at = (country: Country, k: string) => rows.find(row => row.comparison === country && row.k === k)!.hit;
    const range = (k: string) => {
        const values = COUNTRIES.map(item => at(item.id, k));
        return `${percent(Math.min(...values))}–${percent(Math.max(...values))}`;
    };
    const hidden = (from: number) => (step < from ? 'reveal-hidden' : undefined);
    return (
        <div className="rc-certainty">
            <HitRateChart shown={step >= 1 ? COUNTRIES.map(item => item.id) : ['laos']} />
            <div className="rc-certainty-text">
                <p>{i18n.t('Each month, pick the model that did best over the months before, and check whether it is also best over the next 12 months. Four models: three modeling packages and the persistence baseline.')}</p>
                <p className={hidden(2)} aria-hidden={step < 2 || undefined}>
                    {rich(i18n.t('Judged on one month, the pick is next year’s best <strong>{{oneMonth}}</strong> of the time; on a year, <strong>{{oneYear}}</strong>. A short evaluation gives an unsure ranking.', { oneMonth: range('1'), oneYear: range('12') }))}
                </p>
                <p className={`rc-note ${hidden(2) ?? ''}`} aria-hidden={step < 2 || undefined}>
                    {i18n.t('Shaded: 90% intervals from resampling whole years. Such intervals on rankings are something the team is looking at; they are not in Chap today.')}
                </p>
            </div>
        </div>
    );
};

export const rankingCertainty: Slide = {
    title: N_('How sure are we of a ranking?'),
    part: 3,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t('How sure are we of a ranking?')} lede={i18n.t('A ranking from a few months of results often changes when more months come in.')} />
            <RankingCertainty step={step} />
        </>
    ),
};
