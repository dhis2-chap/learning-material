import './bbcSlides.css';
import { i18n, N_ } from '@learning-material/deck';
import { BLOCK, countsOf, MODELS, SPLITS } from '../bbc';

// The evaluation as a picture: one row per model, one column per split point (time runs to the right), each square
// tinted by the score. Columns on the right hold averages. `counts` marks which split points a draw took, and `focus`
// dims the squares a step is not about. The row under the models shows the draw: one box per drawn block, with the
// number of times each month was drawn in it.

// The first letter of each month name, January to December.
const MONTHS = N_('JFMAMJJASOND');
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

/** The lane of each block: 0 unless it shares a month with an earlier block, so boxes that overlap are drawn one inside the other. */
const lanesOf = (starts: number[]): number[] => {
    const lanes: number[] = [];
    const shares = (a: number, b: number) => Math.min((a - b + SPLITS) % SPLITS, (b - a + SPLITS) % SPLITS) < BLOCK;
    starts.forEach((start, index) => {
        const taken = new Set(starts.slice(0, index).flatMap((earlier, other) => (shares(start, earlier) ? [lanes[other]] : [])));
        let lane = 0;
        while (taken.has(lane) && lane < 3) lane++;
        lanes.push(lane);
    });
    return lanes;
};
const PARTS = ['first', 'middle', 'last'];

export const ScoreGrid = ({
    scores,
    counts,
    starts,
    shown,
    leftShown = true,
    focus = 'all',
    pick,
    columns,
}: {
    scores: number[][];
    /** How many times a draw took each split point; leave out to show the evaluation as it is. */
    counts?: number[];
    /** Where each drawn block starts, in the order drawn; `shown` is how many of them are on the slide yet (all, if left out). */
    starts?: number[];
    shown?: number;
    /** Mark the months no block took. */
    leftShown?: boolean;
    focus?: 'all' | 'drawn' | 'left';
    pick?: number;
    columns: SideColumn[];
}) => {
    const blocks = (starts ?? []).slice(0, shown ?? starts?.length);
    const lanes = lanesOf(blocks);
    const drawn = starts ? countsOf(blocks) : counts;
    const months = i18n.t(MONTHS);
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
                        <th key={split} className="bbc-grid-month">{months[split % 12]}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {MODELS.map((name, model) => (
                    <tr key={name}>
                        <th className="bbc-grid-model">{i18n.t('Model {{name}}', { name })}</th>
                        {scores.map((row, split) => (
                            <td key={split} className={lit(split, model) ? (counts && focus === 'left' ? 'bbc-grid-cell bbc-grid-test' : 'bbc-grid-cell') : 'bbc-grid-cell bbc-grid-dim'}>
                                <span style={{ background: tint(row[model]) }} title={i18n.t('{{score}}% better than the baseline model', { score: row[model] })} />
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
                    <th className="bbc-grid-model">{i18n.t('Times drawn')}</th>
                    {Array.from({ length: SPLITS }, (_, split) => {
                        const count = drawn?.[split] ?? 0;
                        return (
                            <td key={split} className="bbc-grid-cell">
                                <div className="bbc-draw">
                                    {blocks.map((start, block) => {
                                        const part = (split - start + SPLITS) % SPLITS;
                                        if (part >= BLOCK) return null;
                                        const newest = shown !== undefined && block === blocks.length - 1;
                                        return (
                                            <i
                                                key={block}
                                                className={`bbc-box bbc-box-${PARTS[part === 0 ? 0 : part === BLOCK - 1 ? 2 : 1]}${newest ? ' bbc-box-new' : ''}`}
                                                style={{ top: lanes[block] * 3, bottom: lanes[block] * 3 }}
                                            />
                                        );
                                    })}
                                    {count > 0 ? <b>{count}</b> : leftShown ? <b className="bbc-draw-left">0</b> : null}
                                </div>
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
        <span><i className="bbc-key-good" />{i18n.t('better than the baseline')}</span>
        <span><i className="bbc-key-bad" />{i18n.t('worse')}</span>
        {draw && <span><i className="bbc-key-drawn" />{i18n.t('a drawn block')}</span>}
        {draw && <span><i className="bbc-key-left" />{i18n.t('drawn 0 times: the “test” set')}</span>}
    </p>
);
