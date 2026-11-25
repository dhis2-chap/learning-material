import './bbcSlides.css';
import { MODELS, SPLITS } from '../bbc';

// The evaluation as a picture: one row per model, one column per split point (time runs to the right), each square
// tinted by the score. Columns on the right hold averages. `counts` marks which split points a draw took, and `focus`
// dims the squares a step is not about.

const MONTHS = 'JFMAMJJASOND';
const FIRST_YEAR = 2017;

export interface SideColumn {
    label: string;
    tone: 'all' | 'drawn' | 'left' | 'known';
    /** One value per model; undefined leaves the cell empty. */
    values: (number | undefined)[];
    /** The model to mark as picked. */
    pick?: number;
    hidden?: boolean;
}

export const one = (value: number) => (Math.round(value * 10) / 10).toFixed(1);

const tint = (score: number) => {
    const strength = Math.min(1, Math.abs(score) / 32) * 0.85;
    return score >= 0 ? `rgba(26, 127, 75, ${strength})` : `rgba(179, 38, 30, ${strength})`;
};

export const ScoreGrid = ({
    scores,
    counts,
    focus = 'all',
    pick,
    columns,
}: {
    scores: number[][];
    /** How many times a draw took each split point; leave out to show the evaluation as it is. */
    counts?: number[];
    focus?: 'all' | 'drawn' | 'left';
    pick?: number;
    columns: SideColumn[];
}) => {
    const lit = (split: number, model: number) =>
        !counts || focus === 'all' || (focus === 'drawn' ? counts[split] > 0 : counts[split] === 0 && model === pick);
    return (
        <table className="bbc-grid">
            <thead>
                <tr>
                    <th />
                    {Array.from({ length: SPLITS / 12 }, (_, year) => (
                        <th key={year} colSpan={12} className="bbc-grid-year">{FIRST_YEAR + year}</th>
                    ))}
                    {columns.map(column => (
                        <th key={column.label} rowSpan={2} className={`bbc-grid-side bbc-tone-${column.tone}${column.hidden ? ' reveal-hidden' : ''}`}>{column.label}</th>
                    ))}
                </tr>
                <tr>
                    <th />
                    {Array.from({ length: SPLITS }, (_, split) => (
                        <th key={split} className="bbc-grid-month">{MONTHS[split % 12]}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {MODELS.map((name, model) => (
                    <tr key={name}>
                        <th className="bbc-grid-model">Model {name}</th>
                        {scores.map((row, split) => (
                            <td key={split} className={lit(split, model) ? 'bbc-grid-cell' : 'bbc-grid-cell bbc-grid-dim'}>
                                <span style={{ background: tint(row[model]) }} title={`${row[model]}% better than the baseline model`} />
                            </td>
                        ))}
                        {columns.map(column => (
                            <td
                                key={column.label}
                                className={`bbc-grid-value bbc-tone-${column.tone}${column.pick === model ? ' bbc-grid-pick' : ''}${column.hidden ? ' reveal-hidden' : ''}`}
                            >
                                {column.values[model] === undefined ? '' : one(column.values[model]!)}
                            </td>
                        ))}
                    </tr>
                ))}
                <tr className={counts ? undefined : 'reveal-hidden'} aria-hidden={!counts || undefined}>
                    <th className="bbc-grid-model">Times drawn</th>
                    {Array.from({ length: SPLITS }, (_, split) => {
                        const count = counts?.[split] ?? 1;
                        return (
                            <td key={split} className="bbc-grid-cell">
                                <span className={count ? 'bbc-mark-drawn' : 'bbc-mark-left'}>{count}</span>
                            </td>
                        );
                    })}
                    <td colSpan={columns.length} />
                </tr>
            </tbody>
        </table>
    );
};

export const GridKey = ({ draw }: { draw: boolean }) => (
    <p className="bbc-key">
        <span><i className="bbc-key-good" />better than the baseline model</span>
        <span><i className="bbc-key-bad" />worse</span>
        {draw && <span><i className="bbc-key-drawn" />drawn 1, 2 or 3 times</span>}
        {draw && <span><i className="bbc-key-left" />drawn 0 times: left out</span>}
    </p>
);
