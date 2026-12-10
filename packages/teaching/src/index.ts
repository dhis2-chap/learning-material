// Teaching blocks shared across presentations: the four Chap baselines in TypeScript, a backtest with
// Chap's headline metrics, the template/configured-model playground, and the slides' interactive views of them.
// Later sessions build on these instead of copying them. Each view imports teaching.css itself: with
// `sideEffects` set, a CSS import in this barrel would be tree-shaken away.

export * from './baselines';
export * from './backtest';
export * from './explain';
export * from './metrics';
export * from './templates';
export * from './BacktestViews';
export * from './BaselineViews';
export * from './EvaluationViews';
export * from './MetricViews';
export { ErrorsPlayground, RegressionMetricPlayground, type RegressionSetting } from './MetricPlayground';
export * from './chapScores';
export * from './ChapMetricViews';
export * from './MetricGuide';
export * from './TemplatePlayground';
export { useChoices } from './store';
export * from './ModelStages';
export * from './ChapEvaluationPlot';
export * from './SamplingViews';
export * from './OutbreakViews';
export * from './RankingViews';
export * from './capacity';
export * from './CapacityViews';
export * from './metricContrast';
export * from './MetricContrastViews';
export { sampleSteps, type SampleSteps } from './sampling';
