import './maeByHand.css';
import './crps.css';
import './coverage.css';
import { useMemo } from 'react';
import { Heading, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';
import { ForecastChart } from './forecastChart';
import { bandsView } from './readingBands.data';

// Coverage: first counted on the invented forecast of 'Reading the bands' (weeks inside the 80% band), then Chap's own
// coverage_10_90 for the backtests saved with this presentation, against the 80% the band promises.

const TITLE = 'Coverage';
const percent = (share: number) => `${Math.round(share * 100)}%`;
/**
 * The configurations of `configurable_baseline_model` on Chap master that differ only in band width, by their
 * `spread_factor` (2, 1, 0.5 and 0, on the log scale; see the package's README and chap_seed.yaml). With 1 its samples
 * are those of Chap's built-in seasonal_shift_persistence.
 */
const PACKAGE = 'configurable_baseline_model';
const PACKAGE_URL = 'https://github.com/chap-models/configurable_baseline_model';
const BAND_WIDTHS: Record<string, string> = {
    wide: 'Wider band',
    baseline: 'Normal band',
    narrow: 'Narrower band',
    point: 'No band',
};

const ChapCoverage = () => {
    const models = chap.data.models
        .flatMap(item => {
            const [modelPackage, configuration] = item.model.split(':');
            const label = modelPackage === PACKAGE ? BAND_WIDTHS[configuration] : undefined;
            return label === undefined || item.coverage_10_90 === null ? [] : [{ id: item.id, label, coverage: item.coverage_10_90 }];
        })
        .sort((a, b) => b.coverage - a.coverage);
    return (
        <div className="coverage-chap">
            <h3>In Chap: one modeling package, configured with {models.length} band widths</h3>
            <div className="coverage-rows">
                {models.map(item => (
                    <div key={item.id} style={{ display: 'contents' }}>
                        <span className="coverage-model">{item.label}</span>
                        <div className="coverage-track">
                            <div className="coverage-bar" style={{ width: percent(Math.min(1, item.coverage)) }} />
                            <div className="coverage-target" />
                        </div>
                        <span className="coverage-value">{percent(item.coverage)}</span>
                    </div>
                ))}
            </div>
            <p className="muted">
                The modeling package is <a href={PACKAGE_URL} target="_blank" rel="noreferrer"><code>{PACKAGE}</code></a>: the
                baseline model seasonal shift persistence, with an option that makes its band wider or narrower around the same
                median. Coverage 10-90 from a backtest on Chap; the dashed line is 80%. The case numbers are simulated.
            </p>
        </div>
    );
};

const CoverageSlide = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    const weeks = view.weeks.length;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <>
            <Heading title={TITLE} lede="How often is what was reported inside the 80% band (from the 10th to the 90th percentile)?" />
            <div className="mae-layout">
                <div>
                    <ForecastChart view={view} show={{ wide: true, median: true, reported: true, misses: true }} width={700} height={215} splitLabels={false} />
                    <div className="mae-result">
                        <div>
                            <span className="mae-value">{percent(view.reportedInside / weeks)}</span>
                            <span className="mae-label">Coverage 10-90</span>
                        </div>
                        <div className="crps-lines">
                            <p>Inside the band in <strong>{view.reportedInside} of {weeks} weeks</strong>. Outside in {weeks - view.reportedInside} (the rings).</p>
                            <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                                The goal is 80%, not 100%. Much lower: the model is too sure. Much higher: the band is too wide.
                            </p>
                        </div>
                    </div>
                </div>
                <div className={hidden(2)} aria-hidden={step < 2 || undefined}>
                    <ChapCoverage />
                </div>
            </div>
        </>
    );
};

export const coverage: Slide = {
    title: TITLE,
    part: 0,
    steps: 2,
    content: ({ step }) => <CoverageSlide step={step} />,
};
