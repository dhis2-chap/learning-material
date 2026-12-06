import './maeByHand.css';
import './crps.css';
import { useMemo } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { ForecastChart } from './forecastChart';
import { bandsView } from './readingBands.data';

// Coverage, counted on the invented forecast of 'Reading the bands': the weeks where what was reported is inside the
// 80% band, against the 80% the band promises. The metric names are chap-core's (assessment/metrics/percentile_coverage.py).

const TITLE = N_('Coverage');
const percent = (share: number) => `${Math.round(share * 100)}%`;

const CoverageSlide = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    const weeks = view.weeks.length;
    const hidden = (at: number) => (step < at ? 'reveal-hidden' : undefined);
    return (
        <>
            <Heading
                title={i18n.t(TITLE)}
                lede={i18n.t('How often is what was reported inside the band? Chap has two coverage metrics: Coverage 10-90 (the 80% band, from the 10th to the 90th percentile) and Coverage 25-75 (the 50% band). Here: Coverage 10-90.')}
            />
            <div>
                <div>
                    <ForecastChart view={view} show={{ wide: true, median: true, reported: true, hits: true, misses: true }} width={1140} height={270} splitLabels={false} />
                    <div className="mae-result">
                        <div>
                            <span className="mae-value">{percent(view.reportedInside / weeks)}</span>
                            <span className="mae-label">{i18n.t('Coverage 10-90')}</span>
                        </div>
                        <div className="crps-lines">
                            <p>{rich(i18n.t('Inside the band in <strong>{{inside}} of {{weeks}} weeks</strong> (the green dots). Outside in {{outside}} (the red rings).', { inside: view.reportedInside, weeks, outside: weeks - view.reportedInside }))}</p>
                            <p className={hidden(1)} aria-hidden={step < 1 || undefined}>
                                {i18n.t('The band should hold about 80%, or more. Much lower: the model is too certain.')}
                            </p>
                            <p className={hidden(2)} aria-hidden={step < 2 || undefined}>
                                {rich(i18n.t('<strong>A warning sign, not a score to pick a model by.</strong> A very wide band always reaches 80% without being a better forecast, so coverage is not a proper scoring rule. Very low coverage is a clear sign that something is off.'))}
                            </p>
                        </div>
                    </div>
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
