import './compareMetrics.css';
import type { ReactNode } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { chap } from '../chap-data';
import { shortOfTarget, skillRatio, targetDistance } from './compareMetrics.compute';

// How Chap turns a model's score and a baseline model's score into one number: not the same way for every metric.
// The two rules shown are two of chap-core's comparison operators (the third, for org unit ranking, is left out); the examples are two backtests saved with this presentation.

const TITLE = N_('How Chap compares a metric with a baseline');
/** `configurable_baseline_model:baseline` gives the same samples as Chap's built-in seasonal shift persistence. */
const BASELINE = 'configurable_baseline_model:baseline';
const PACKAGE = 'configurable_baseline_model';
/** The target of Chap's coverage_10_90. */
const COVERAGE_TARGET = 0.8;

const percent = (share: number, digits = 0) => `${(share * 100).toFixed(digits)}%`;
const points = (share: number) => (Math.abs(share) * 100).toFixed(1);

const example = () => {
    const baseline = chap.data.models.find(item => item.model === BASELINE);
    const model = chap.data.models.filter(item => !item.model.startsWith(`${PACKAGE}:`)).sort((a, b) => a.crps - b.crps)[0];
    return baseline && model && baseline.coverage_10_90 !== null && model.coverage_10_90 !== null
        ? { baseline: { ...baseline, coverage: baseline.coverage_10_90 }, model: { ...model, coverage: model.coverage_10_90 } }
        : undefined;
};

const Rule = ({ kind, metrics, rule, hidden, children }: { kind: string; metrics: string; rule: string; hidden: boolean; children?: ReactNode }) => (
    <div className={hidden ? 'card compare-rule reveal-hidden' : 'card compare-rule'} aria-hidden={hidden || undefined}>
        <h3>{kind}</h3>
        <p className="compare-metrics">{metrics}</p>
        <p className="compare-how">{rule}</p>
        {children}
    </div>
);

const CompareMetrics = ({ step }: { step: number }) => {
    const found = example();
    return (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('Not every metric can be compared in the same way. Each metric has its own rule.')} />
            <div className="cards cards-2">
                <Rule kind={i18n.t('Lower is better')} metrics={i18n.t('MAE, RMSE, CRPS, Winkler score')} rule={i18n.t('How much lower is the score than the baseline’s, as a share?')} hidden={false}>
                    {found && (
                        <p className="compare-example">
                            {rich(
                                i18n.t('CRPS {{model}} against {{baseline}}:<br/>1 − {{model}} ÷ {{baseline}} = <strong>{{percent}} better</strong>', {
                                    model: found.model.crps.toFixed(1),
                                    baseline: found.baseline.crps.toFixed(1),
                                    percent: percent(skillRatio(found.model.crps, found.baseline.crps)),
                                }),
                            )}
                        </p>
                    )}
                </Rule>
                <Rule kind={i18n.t('Has a target')} metrics={i18n.t('Coverage')} rule={i18n.t('How much closer to the target is the score than the baseline’s? The baseline’s distance minus the model’s.')} hidden={step < 1}>
                    {found && (
                        <p className="compare-example">
                            {rich(
                                i18n.t(
                                    'Coverage 10-90, target {{target}}:<br/>baseline {{baseline}} is {{baselineShort}} points short, model {{model}} is {{modelShort}} short.<br/>{{baselineShort}} − {{modelShort}} = <strong>{{closer}} points closer</strong>',
                                    {
                                        target: percent(COVERAGE_TARGET),
                                        baseline: percent(found.baseline.coverage, 1),
                                        baselineShort: points(shortOfTarget(found.baseline.coverage, COVERAGE_TARGET)),
                                        model: percent(found.model.coverage, 1),
                                        modelShort: points(shortOfTarget(found.model.coverage, COVERAGE_TARGET)),
                                        closer: points(targetDistance(found.model.coverage, found.baseline.coverage, COVERAGE_TARGET)),
                                    },
                                ),
                            )}
                        </p>
                    )}
                    <p className="muted">{i18n.t('At {{target}} or above counts as on target.', { target: percent(COVERAGE_TARGET) })}</p>
                </Rule>
            </div>
            <p className={step < 2 ? 'compare-all reveal-hidden' : 'compare-all'} aria-hidden={step < 2 || undefined}>
                {rich(i18n.t('<strong>In both:</strong> above 0 means better than the baseline, 0 the same, below 0 worse.'))}
                {found && <span className="muted">{' '}{rich(i18n.t('Example: <code>{{model}}</code> against seasonal shift persistence, simulated cases.', { model: found.model.model }))}</span>}
            </p>
        </>
    );
};

export const compareMetrics: Slide = {
    title: TITLE,
    part: 0,
    steps: 2,
    content: ({ step }) => <CompareMetrics step={step} />,
};
