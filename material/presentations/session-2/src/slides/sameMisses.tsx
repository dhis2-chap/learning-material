import './readingBands.css';
import './sameMisses.css';
import { useMemo } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';
import { missesAtHorizon, type Miss, type ScoredForecast } from './sameMisses.compute';

// A try at saying 'Forecast windows each metric weighs most' with one plot: one org unit of the same backtest, its
// forecasts made a fixed number of weeks ahead, and under each forecast how much of MAE and of RMSE it stands for.
// Within one org unit the scale is the same all the way, so a large miss looks large; large against small org units
// is the next slide's point ('Why we use the log scale').

const TITLE = N_('The same misses in MAE and in RMSE');
/** The org unit with the largest misses in the backtest, so one miss stands out. Chap knows org units by id only. */
const ORG_UNIT = 'rO2RVJWHpCe';
/** Weeks ahead. The backtest has a split every 4 weeks, so one horizon gives one forecast every 4 weeks. */
const HORIZON = 4;

const savedForecasts = (): ScoredForecast[] => {
    const { orgUnits, periods, forecasts } = chap.data.metricScores;
    return forecasts.map(([orgUnit, , period, horizon, reported, q10, q25, q50, q75, q90, absoluteError]) => ({
        orgUnit: orgUnits[orgUnit], period: periods[period], horizon, reported, q10, q25, q50, q75, q90, absoluteError,
    }));
};

const percent = (share: number) => `${Math.round(share * 100)}%`;
/** '2025W35' as 'W35'. */
const week = (period: string) => period.replace(/^\d{4}/, '');

const CHART = { width: 1140, left: 132, right: 16, top: 16, plot: 210, labels: 30, row: 62, gap: 22 };
const BAR = 26;

const tickStep = (max: number) => {
    const raw = max / 4;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};

/** A row of bars under the plot, one per forecast: its share of a metric. */
const ShareRow = ({ label, note, shares, xs, y, top, kind, hidden }: { label: string; note: string; shares: number[]; xs: number[]; y: number; top: number; kind: 'mae' | 'rmse'; hidden: boolean }) => (
    <g className={hidden ? 'same-misses-hidden' : 'same-misses-shown'} aria-hidden={hidden || undefined}>
        <text x={0} y={y + CHART.row - 22} className="same-misses-row-label">{label}</text>
        <text x={0} y={y + CHART.row - 4} className="reading-bands-tick same-misses-row-note">{note}</text>
        <line x1={CHART.left} x2={CHART.width - CHART.right} y1={y + CHART.row} y2={y + CHART.row} className="reading-bands-grid" />
        {shares.map((share, index) => {
            const height = Math.max((share / top) * (CHART.row - 16), 1);
            return (
                <g key={index}>
                    <rect x={xs[index] - BAR / 2} y={y + CHART.row - height} width={BAR} height={height} rx={2} className={`same-misses-bar same-misses-${kind}`} />
                    <text x={xs[index]} y={y + CHART.row - height - 4} textAnchor="middle" className="same-misses-share">{percent(share)}</text>
                </g>
            );
        })}
    </g>
);

const SameMissesChart = ({ misses, reported, step }: { misses: Miss[]; reported: { period: string; value: number }[]; step: number }) => {
    const top = Math.max(...reported.map(item => item.value), ...misses.map(miss => miss.q90));
    const tick = tickStep(top);
    const maxY = Math.ceil((top * 1.02) / tick) * tick;
    const ticks = Array.from({ length: Math.round(maxY / tick) + 1 }, (_, index) => index * tick);
    const slot = (CHART.width - CHART.left - CHART.right) / reported.length;
    const indexOf = new Map(reported.map((item, index) => [item.period, index]));
    const xAt = (index: number) => CHART.left + (index + 0.5) * slot;
    const yOf = (value: number) => CHART.top + CHART.plot - (value / maxY) * CHART.plot;
    const xs = misses.map(miss => xAt(indexOf.get(miss.period) ?? 0));
    const maeY = CHART.top + CHART.plot + CHART.labels;
    const rmseY = maeY + CHART.row + CHART.gap;
    const height = rmseY + CHART.row + 4;
    // One scale for both rows, so a bar in one can be held against the bar in the other.
    const topShare = Math.max(...misses.flatMap(miss => [miss.shareMae, miss.shareRmse]), 0.01);
    return (
        <svg className="reading-bands-chart" viewBox={`0 0 ${CHART.width} ${height}`} role="img"
            aria-label={i18n.t("Reported cases in one org unit, its forecasts made {{horizon}} weeks ahead, and each forecast's share of MAE and of RMSE", { horizon: HORIZON })}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={CHART.left} x2={CHART.width - CHART.right} y1={yOf(value)} y2={yOf(value)} className="reading-bands-grid" />
                    <text x={CHART.left - 8} y={yOf(value) + 5} className="reading-bands-tick" textAnchor="end">{value}</text>
                </g>
            ))}
            <text x={0} y={CHART.top + 5} className="reading-bands-tick">{i18n.t('cases')}</text>
            {misses.map((miss, index) => (
                <g key={miss.period}>
                    <rect x={xs[index] - 9} y={yOf(miss.q90)} width={18} height={Math.max(yOf(miss.q10) - yOf(miss.q90), 1)} className="reading-bands-wide" />
                    <rect x={xs[index] - 9} y={yOf(miss.q75)} width={18} height={Math.max(yOf(miss.q25) - yOf(miss.q75), 1)} className="reading-bands-mid" />
                    <text x={xs[index]} y={CHART.top + CHART.plot + 20} className="reading-bands-tick" textAnchor="middle">{week(miss.period)}</text>
                </g>
            ))}
            <polyline points={reported.map((item, index) => `${xAt(index)},${yOf(item.value)}`).join(' ')} className="reading-bands-reported same-misses-reported" />
            {misses.map((miss, index) => (
                <g key={miss.period}>
                    <line x1={xs[index]} x2={xs[index]} y1={yOf(miss.q50)} y2={yOf(miss.reported)} className="reading-bands-error" />
                    <line x1={xs[index] - 13} x2={xs[index] + 13} y1={yOf(miss.q50)} y2={yOf(miss.q50)} className="reading-bands-median" />
                    <circle cx={xs[index]} cy={yOf(miss.reported)} r={5} className="same-misses-dot" />
                </g>
            ))}
            <ShareRow label={i18n.t('Share of MAE')} note={i18n.t('the misses')} shares={misses.map(miss => miss.shareMae)} xs={xs} y={maeY} top={topShare} kind="mae" hidden={step < 1} />
            <ShareRow label={i18n.t('Share of RMSE')} note={i18n.t('the misses squared')} shares={misses.map(miss => miss.shareRmse)} xs={xs} y={rmseY} top={topShare} kind="rmse" hidden={step < 2} />
        </svg>
    );
};

const SameMisses = ({ step }: { step: number }) => {
    const { misses, reported } = useMemo(() => missesAtHorizon(savedForecasts(), ORG_UNIT, HORIZON), []);
    if (misses.length < 2) return <p className="muted">{i18n.t('Too few forecasts {{horizon}} weeks ahead for this org unit in the saved backtest.', { horizon: HORIZON })}</p>;
    const largest = misses.reduce((best, miss) => (miss.absoluteError > best.absoluteError ? miss : best));
    return (
        <>
            <SameMissesChart misses={misses} reported={reported} step={step} />
            <p className="muted same-misses-legend">
                <span className="same-misses-key same-misses-key-reported" />{i18n.t('reported')}
                <span className="same-misses-key same-misses-key-forecast" />{i18n.t('forecast made {{horizon}} weeks ahead: median, 50% and 80% bands', { horizon: HORIZON })}
                <span className="same-misses-key same-misses-key-error" />{i18n.t('how far off')}
                <span className="same-misses-source">{i18n.t('Org unit {{orgUnit}}, backtest of {{model}}. Cases are simulated.', { orgUnit: ORG_UNIT, model: chap.data.metricScores.backtest.model })}</span>
            </p>
            <p className={step < 2 ? 'same-misses-conclusion reveal-hidden' : 'same-misses-conclusion'} aria-hidden={step < 2 || undefined}>
                {rich(i18n.t(
                    'The miss in {{week}} ({{cases}} cases) is <strong>{{maeShare}} of MAE</strong> but <strong>{{rmseShare}} of RMSE</strong>. RMSE is mostly about the largest misses; in MAE every case off counts the same.',
                    { week: week(largest.period), cases: Math.round(largest.absoluteError), maeShare: percent(largest.shareMae), rmseShare: percent(largest.shareRmse) },
                ))}
            </p>
        </>
    );
};

export const sameMisses: Slide = {
    title: TITLE,
    part: 0,
    steps: 2,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('One org unit, one forecast every 4 weeks, each made {{horizon}} weeks ahead. How much of each metric does each forecast stand for?', { horizon: HORIZON })} />
            <SameMisses step={step} />
        </>
    ),
};
