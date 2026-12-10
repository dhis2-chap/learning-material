import './lineChart.css';

// A plain line chart for the "what can go wrong" slides: lines over periods, an optional forecast band with its
// median, and an optional dashed marker (when predicting starts, when two org units merge).

export interface Line {
    values: (number | null)[];
    className: string;
}

export interface Band {
    /** Index of the first period the band covers. */
    start: number;
    low: number[];
    median: number[];
    high: number[];
    className?: string;
}

export interface LineChartProps {
    labels: string[];
    lines: Line[];
    bands?: Band[];
    marker?: { index: number; label: string };
    /** Show every nth period label. */
    labelEvery?: number;
    /** Points drawn as rings, such as a value that was reported later. */
    rings?: { index: number; value: number; className: string }[];
    label: string;
    height?: number;
}

const tickStep = (max: number) => {
    const raw = max / 5;
    const power = 10 ** Math.floor(Math.log10(raw || 1));
    return [1, 2, 2.5, 5, 10].map(factor => factor * power).find(step => step >= raw) ?? power * 10;
};

const path = (points: [number, number][]) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join(' ');

/** Lines broken where a value is missing. */
const segments = (values: (number | null)[]) => {
    const parts: [number, number][][] = [];
    let current: [number, number][] = [];
    values.forEach((value, index) => {
        if (value == null) {
            if (current.length) parts.push(current);
            current = [];
        } else current.push([index, value]);
    });
    if (current.length) parts.push(current);
    return parts;
};

export const LineChart = ({ labels, lines, bands = [], marker, labelEvery = 1, rings = [], label, height = 300 }: LineChartProps) => {
    const width = 1000;
    const box = { left: 56, right: 16, top: 24, bottom: 34 };
    const top = Math.max(1e-9, ...lines.flatMap(line => line.values.map(value => value ?? 0)), ...bands.flatMap(band => band.high), ...rings.map(ring => ring.value));
    const tick = tickStep(top);
    const maxY = Math.ceil((top * 1.02) / tick) * tick;
    const ticks = Array.from({ length: Math.round(maxY / tick) + 1 }, (_, index) => index * tick);
    const plotWidth = width - box.left - box.right;
    const plotHeight = height - box.top - box.bottom;
    const slot = plotWidth / labels.length;
    const xOf = (index: number) => box.left + (index + 0.5) * slot;
    const yOf = (value: number) => box.top + plotHeight - (value / maxY) * plotHeight;
    const tickLabel = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    return (
        <svg className="line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
            {ticks.map(value => (
                <g key={value}>
                    <line x1={box.left} x2={width - box.right} y1={yOf(value)} y2={yOf(value)} className="line-chart-grid" />
                    <text x={box.left - 8} y={yOf(value) + 5} className="line-chart-tick" textAnchor="end">{tickLabel(value)}</text>
                </g>
            ))}
            {labels.map((text, index) => (index % labelEvery === 0 ? (
                <text key={index} x={xOf(index)} y={height - 10} className="line-chart-tick" textAnchor="middle">{text}</text>
            ) : null))}
            {marker && (
                <g>
                    <line x1={xOf(marker.index) - slot / 2} x2={xOf(marker.index) - slot / 2} y1={box.top - 6} y2={box.top + plotHeight} className="line-chart-marker" />
                    <text x={xOf(marker.index) - slot / 2 + 6} y={box.top + 6} className="line-chart-marker-label">{marker.label}</text>
                </g>
            )}
            {bands.map((band, number) => {
                const xs = band.low.map((_, index) => xOf(band.start + index));
                const upper = xs.map((x, index): [number, number] => [x, yOf(band.high[index])]);
                const lower = xs.map((x, index): [number, number] => [x, yOf(band.low[index])]).reverse();
                return (
                    <g key={number} className={band.className}>
                        <path d={`${path(upper)} ${path(lower).replace('M', 'L')} Z`} className="line-chart-band" />
                        <path d={path(xs.map((x, index) => [x, yOf(band.median[index])]))} className="line-chart-median" />
                    </g>
                );
            })}
            {lines.map((line, number) =>
                segments(line.values).map((part, index) => (
                    <g key={`${number}-${index}`} className={line.className}>
                        <path d={path(part.map(([at, value]) => [xOf(at), yOf(value)]))} className="line-chart-line" />
                        {part.length === 1 && <circle cx={xOf(part[0][0])} cy={yOf(part[0][1])} r={4} className="line-chart-dot" />}
                    </g>
                )),
            )}
            {rings.map(ring => <circle key={ring.index} cx={xOf(ring.index)} cy={yOf(ring.value)} r={6} className={ring.className} />)}
        </svg>
    );
};
