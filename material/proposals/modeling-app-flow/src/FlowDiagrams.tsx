import './flow-diagrams.css';

/**
 * The Modeling App user flow today and as proposed, redrawn from the team's meeting artifact (November 2026).
 * Blue boxes are done by a person, green ones by Chap on its own, grey ones by another service on the instance.
 */

const Arrow = ({ d, auto = false, both = false }: { d: string; auto?: boolean; both?: boolean }) => (
    <path
        className={auto ? 'fd-arrow-auto' : 'fd-arrow'}
        d={d}
        markerEnd={auto ? 'url(#fd-head-auto)' : 'url(#fd-head)'}
        markerStart={both ? 'url(#fd-head-start)' : undefined}
    />
);

const Markers = () => (
    <defs>
        <marker id="fd-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L10 5L0 10z" className="fd-head" />
        </marker>
        <marker id="fd-head-start" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M10 0L0 5L10 10z" className="fd-head" />
        </marker>
        <marker id="fd-head-auto" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L10 5L0 10z" className="fd-head-auto" />
        </marker>
        <marker id="fd-head-warn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L10 5L0 10z" className="fd-head-warn" />
        </marker>
    </defs>
);

interface Step {
    page: string;
    lines: [string, ...string[]];
    perPackage?: boolean;
}

const TODAY: Step[] = [
    { page: 'Climate app / OCS', lines: ['1 Import rainfall', 'into a DHIS2', 'data element'] },
    { page: 'Models page', lines: ['2 Configure each', 'package to accept', 'rainfall'], perPackage: true },
    { page: 'Datasets page', lines: ['3 Build a dataset', 'and map each column', 'to a data item'] },
    { page: 'Evaluate page', lines: ['4 Start an', 'evaluation and pick', 'backtest settings'], perPackage: true },
    { page: 'Compare page', lines: ['5 Compare', 'evaluations'] },
    { page: 'Predict page', lines: ['6 Set up a', 'prediction'] },
];

const BOX_W = 160;
const GAP = 20;
const boxX = (index: number) => 10 + index * (BOX_W + GAP);

/** Six pages in two apps, one person, and the links that person keeps in their head. */
export const TodayFlow = () => (
    <svg
        className="flow-diagram"
        viewBox="0 0 1100 206"
        role="img"
        aria-label="Six manual steps today: import rainfall in the Climate app, configure each modeling package, build a dataset and map columns, start an evaluation per package, compare, set up a prediction."
    >
        <Markers />
        <path className="fd-dash" d="M95 58 C95 8, 455 8, 455 56" markerEnd="url(#fd-head-warn)" />
        <text className="fd-tw" x="275" y="12" textAnchor="middle">
            same data element, linked by hand
        </text>
        <path className="fd-dash" d="M275 58 C275 50, 455 50, 455 56" />
        <text className="fd-tw" x="335" y="46" textAnchor="middle">
            covariate names must match
        </text>
        {TODAY.map((step, index) => {
            const x = boxX(index);
            return (
                <g key={step.page}>
                    <rect className="fd-box" x={x} y={58} width={BOX_W} height={100} rx={6} />
                    <text className="fd-tm" x={x + 12} y={78}>
                        {step.page}
                    </text>
                    {step.lines.map((line, lineIndex) => (
                        <text key={line} className={lineIndex === 0 ? 'fd-tb' : 'fd-t'} x={x + 12} y={100 + lineIndex * 18}>
                            {line}
                        </text>
                    ))}
                    {step.perPackage && (
                        <>
                            <rect className="fd-badge" x={x + 66} y={149} width={84} height={18} rx={9} />
                            <text className="fd-badge-t" x={x + 108} y={162} textAnchor="middle">
                                × per package
                            </text>
                        </>
                    )}
                    {index > 0 && <Arrow d={`M${x - GAP} 108H${x - 2}`} />}
                </g>
            );
        })}
        <path className="fd-arrow" d="M10 180V186H1070V180" style={{ stroke: 'var(--line)' }} />
        <text className="fd-t" x="540" y="202" textAnchor="middle">
            All six steps are done by the same person, who has to understand models, data elements and backtesting.
        </text>
    </svg>
);

/** Four lanes: a person sets up, OCS or CAPS supplies data, Chap configures and evaluates, a person reviews and promotes. */
export const ProposedFlow = () => (
    <svg
        className="flow-diagram"
        viewBox="0 0 1100 356"
        role="img"
        aria-label="Proposed flow: a data setup person chooses target, covariates, sources and modeling packages; OCS or CAPS lists and imports climate sources; Chap configures, tunes and backtests each model and notifies; a reviewer reads ranked results and promotes one model to predictions."
    >
        <Markers />
        <rect className="fd-lane-person" x="0" y="0" width="1100" height="82" />
        <rect className="fd-lane-ext" x="0" y="86" width="1100" height="76" />
        <rect className="fd-lane-auto" x="0" y="166" width="1100" height="92" />
        <rect className="fd-lane-person" x="0" y="262" width="1100" height="94" />

        <text className="fd-lane-label" x="14" y="36">Data setup</text>
        <text className="fd-tm" x="14" y="54">Person</text>
        <text className="fd-lane-label" x="14" y="120">OCS / CAPS</text>
        <text className="fd-tm" x="14" y="138">Same instance</text>
        <text className="fd-lane-label" x="14" y="206">Chap</text>
        <text className="fd-tm" x="14" y="224">Automatic</text>
        <text className="fd-lane-label" x="14" y="304">Model review</text>
        <text className="fd-tm" x="14" y="322">Person</text>

        <rect className="fd-box-person" x="150" y="10" width="230" height="62" rx="6" />
        <text className="fd-tb" x="164" y="31">Set up a forecast</text>
        <text className="fd-t" x="164" y="48">target, covariates + sources,</text>
        <text className="fd-t" x="164" y="65">modeling packages to try</text>

        <rect className="fd-box" x="150" y="100" width="230" height="52" rx="6" />
        <text className="fd-tb" x="164" y="121">Climate sources</text>
        <text className="fd-t" x="164" y="139">listed, imported if missing</text>
        <Arrow d="M215 76V96" both />
        <text className="fd-tm" x="226" y="90">asks / imports</text>

        <Arrow d="M380 41H392V213H406" auto />
        <text className="fd-ta" x="398" y="36">Start</text>

        {[
            { x: 410, lines: ['Configure each', 'package with the', 'chosen covariates'] },
            { x: 600, lines: ['Tune each model', 'HPO, or the', 'default configuration'] },
            { x: 790, lines: ['Backtest and rank', 'every model on', 'held-out periods'] },
        ].map((box, index) => (
            <g key={box.x}>
                <rect className="fd-box-auto" x={box.x} y={180} width={160} height={66} rx={6} />
                {box.lines.map((line, lineIndex) => (
                    <text key={line} className={lineIndex === 0 ? 'fd-tb' : 'fd-t'} x={box.x + 14} y={201 + lineIndex * 17}>
                        {line}
                    </text>
                ))}
                {index > 0 && <Arrow d={`M${box.x - 30} 213H${box.x - 2}`} auto />}
            </g>
        ))}
        <text className="fd-tm" x="1086" y="208" textAnchor="end">Hours</text>
        <text className="fd-tm" x="1086" y="224" textAnchor="end">Long job</text>

        <Arrow d="M870 248V278" auto />
        <text className="fd-ta" x="880" y="268">notify</text>

        <rect className="fd-box-person" x="790" y="280" width="160" height="62" rx="6" />
        <text className="fd-tb" x="804" y="301">Review ranked</text>
        <text className="fd-t" x="804" y="318">results, pick one</text>
        <text className="fd-t" x="804" y="335">good enough to use</text>
        <rect className="fd-box-person" x="966" y="280" width="124" height="62" rx="6" />
        <text className="fd-tb" x="978" y="306">Promote to</text>
        <text className="fd-tb" x="978" y="324">predictions</text>
        <Arrow d="M950 311H964" />

        <text className="fd-tm" x="150" y="298">May be a different person</text>
        <text className="fd-t" x="150" y="316">from the one who set up the data.</text>
        <text className="fd-t" x="150" y="333">Never sees packages, datasets or</text>
        <text className="fd-t" x="150" y="350">covariate mappings.</text>
    </svg>
);

export const FlowLegend = () => (
    <p className="flow-legend">
        <span><i className="sw-person" />A person does this</span>
        <span><i className="sw-auto" />Chap does this automatically</span>
        <span><i className="sw-ext" />Another service on the instance</span>
    </p>
);
