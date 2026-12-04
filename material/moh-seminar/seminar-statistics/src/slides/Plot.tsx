import './plot.css';
import type { ReactNode } from 'react';

// One small plot for every picture in this deck: points, lines and bars on two axes, drawn large enough to read on
// a projector. Each mark has a class from plot.css that gives its colour.

export type XY = { x: number; y: number };
export type Mark =
    | { kind: 'points'; data: XY[]; className: string; radius?: number }
    | { kind: 'curve'; data: XY[]; className: string }
    | { kind: 'bars'; data: (XY & { width: number })[]; className: string }
    | { kind: 'area'; from: number; to: number; className: string }
    | { kind: 'band'; data: { x: number; low: number; high: number }[]; className: string }
    | { kind: 'marker'; x: number; className: string }
    | { kind: 'segments'; data: { x: number; from: number; to: number }[]; className: string }
    | { kind: 'labels'; data: (XY & { text: string })[]; className: string };

const WIDTH = 760;
const PAD = { top: 14, right: 16, bottom: 58, left: 88 };

const niceTicks = ([low, high]: [number, number], target = 5) => {
    const size = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find(step => (high - low) / step <= target) ?? (high - low) / target;
    const ticks = [];
    for (let tick = Math.ceil(low / size) * size; tick <= high + 1e-9; tick += size) ticks.push(Number(tick.toFixed(6)));
    return ticks;
};

export const Plot = ({
    x: xDomain, y: yDomain, marks, xLabel, yLabel, label, height = 420, xTicks, xTick = String, yTick = String, children,
}: {
    x: [number, number];
    y: [number, number];
    marks: Mark[];
    xLabel: string;
    yLabel: string;
    /** What the plot shows, for screen readers. */
    label: string;
    height?: number;
    xTicks?: number[];
    xTick?: (value: number) => string;
    yTick?: (value: number) => string;
    children?: ReactNode;
}) => {
    const plotWidth = WIDTH - PAD.left - PAD.right;
    const plotHeight = height - PAD.top - PAD.bottom;
    const x = (value: number) => PAD.left + ((value - xDomain[0]) / (xDomain[1] - xDomain[0])) * plotWidth;
    const y = (value: number) => PAD.top + (1 - (value - yDomain[0]) / (yDomain[1] - yDomain[0])) * plotHeight;
    const clip = `clip-${label.replace(/[^a-z0-9]/gi, '').slice(0, 24)}-${height}`;
    return (
        <svg className="stat-plot" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label}>
            <clipPath id={clip}><rect x={PAD.left} y={PAD.top} width={plotWidth} height={plotHeight} /></clipPath>
            {marks.filter(mark => mark.kind === 'area').map((mark, index) => mark.kind === 'area' && (
                <rect key={index} className={mark.className} x={PAD.left} width={plotWidth}
                    y={y(Math.min(mark.to, yDomain[1]))} height={Math.max(0, y(Math.max(mark.from, yDomain[0])) - y(Math.min(mark.to, yDomain[1])))} />
            ))}
            {niceTicks(yDomain).map(tick => (
                <g key={tick}>
                    <line className={tick === 0 ? 'stat-zero' : 'stat-grid'} x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
                    <text className="stat-tick" x={PAD.left - 10} y={y(tick) + 6} textAnchor="end">{yTick(tick)}</text>
                </g>
            ))}
            {(xTicks ?? niceTicks(xDomain, 8)).map(tick => (
                <text key={tick} className="stat-tick" x={x(tick)} y={height - PAD.bottom + 24} textAnchor="middle">{xTick(tick)}</text>
            ))}
            <text className="stat-axis" x={PAD.left + plotWidth / 2} y={height - 8} textAnchor="middle">{xLabel}</text>
            <text className="stat-axis" transform={`translate(18 ${PAD.top + plotHeight / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>
            <g clipPath={`url(#${clip})`}>
                {marks.map((mark, index) => {
                    if (mark.kind === 'bars') {
                        return mark.data.map((bar, at) => (
                            <rect key={`${index}-${at}`} className={mark.className} x={x(bar.x - bar.width / 2)} width={Math.max(1, x(bar.x + bar.width / 2) - x(bar.x - bar.width / 2))}
                                y={Math.min(y(bar.y), y(0))} height={Math.abs(y(bar.y) - y(0))} />
                        ));
                    }
                    if (mark.kind === 'points') {
                        return mark.data.map((point, at) => <circle key={`${index}-${at}`} className={mark.className} cx={x(point.x)} cy={y(point.y)} r={mark.radius ?? 4.5} />);
                    }
                    if (mark.kind === 'curve') {
                        return <polyline key={index} className={mark.className} points={mark.data.map(point => `${x(point.x).toFixed(1)},${y(point.y).toFixed(1)}`).join(' ')} />;
                    }
                    if (mark.kind === 'band') {
                        const edge = (side: 'low' | 'high') => mark.data.map(point => `${x(point.x).toFixed(1)},${y(point[side]).toFixed(1)}`);
                        return <polygon key={index} className={mark.className} points={[...edge('high'), ...edge('low').reverse()].join(' ')} />;
                    }
                    if (mark.kind === 'segments') {
                        return mark.data.map((segment, at) => <line key={`${index}-${at}`} className={mark.className} x1={x(segment.x)} x2={x(segment.x)} y1={y(segment.from)} y2={y(segment.to)} />);
                    }
                    if (mark.kind === 'labels') {
                        return mark.data.map((item, at) => <text key={`${index}-${at}`} className={mark.className} x={x(item.x)} y={y(item.y)} textAnchor="middle">{item.text}</text>);
                    }
                    if (mark.kind === 'marker') return <line key={index} className={mark.className} x1={x(mark.x)} x2={x(mark.x)} y1={PAD.top} y2={PAD.top + plotHeight} />;
                    return null;
                })}
            </g>
            {children}
        </svg>
    );
};

/** A curve drawn from a function, at `count` evenly spaced x values. */
export const curveOf = (fn: (x: number) => number, [from, to]: [number, number], count = 80): XY[] =>
    Array.from({ length: count + 1 }, (_, index) => {
        const x = from + ((to - from) * index) / count;
        return { x, y: fn(x) };
    });
