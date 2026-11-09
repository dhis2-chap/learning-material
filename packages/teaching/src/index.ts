// Teaching blocks shared across presentations: the four Chap baselines in TypeScript, a backtest with
// its metrics, the template/configured-model playground, and the slides' interactive views of them.
// Later sessions build on these instead of copying them. Each view imports teaching.css itself: with
// `sideEffects` set, a CSS import in this barrel would be tree-shaken away.

export * from './baselines';
export * from './backtest';
export * from './templates';
export * from './BacktestViews';
export * from './BaselineViews';
export * from './TemplatePlayground';
export { useChoices } from './store';
