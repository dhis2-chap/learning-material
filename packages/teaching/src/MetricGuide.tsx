import type { ReactNode } from 'react';
import { Heading, i18n, N_, Quiz, type Presentation, type QuizOption } from '@learning-material/deck';
import type { ChapBacktestScores } from '@learning-material/data';
import { ChapMetricByModel } from './ChapMetricViews';
import { metricById, type MetricId } from './metrics';
import { MetricPlayground } from './MetricViews';

/**
 * The text of a guide is set when its module loads: mark the strings with `N_('…')` (the guide shows them with
 * `i18n.t`), and give the ReactNode parts as components (`body: <IdeaBody />`) whose render calls `i18n.t`.
 */
export interface MetricGuideContent {
    slug: string;
    metric: MetricId;
    /** The guide's title, e.g. "MAE: cases off, on average". */
    title: string;
    /** One sentence for the title slide. */
    lede: string;
    /** Slide 2: what it measures, with a worked example. */
    idea: { title: string; lede: string; body: ReactNode };
    /** Slide 3: the interactive view (defaults to `MetricPlayground`). */
    tryIt: { lede: string; view?: ReactNode };
    /** Slide 4: Chap's scores for every backtest on one dataset, from the presentation's own snapshot. */
    backtest: { lede: string; note: ReactNode };
    /** The presentation's saved Chap scores: `chap.data.backtestScores` (`METRIC_REQUESTS`). */
    backtests: ChapBacktestScores[];
    /** Slide 5: when the metric misleads. */
    trap: { title: string; lede: string; body: ReactNode };
    quiz: { question: string; options: QuizOption[] };
    takeaways: ReactNode[];
}

export const METRIC_GUIDE_PARTS = [N_('The idea'), N_('In a backtest'), N_('Check')];

/** A string takeaway is translated; a ReactNode one translates itself. */
const translated = (item: ReactNode) => (typeof item === 'string' ? i18n.t(item) : item);

/** A seven-slide guide to one metric, the same shape for all six, so they read as a set. */
export const metricGuide = (content: MetricGuideContent): Presentation => {
    const metric = metricById(content.metric);
    return {
        slug: content.slug,
        label: N_('Metric guide'),
        title: content.title,
        parts: METRIC_GUIDE_PARTS,
        slides: [
            {
                title: content.title,
                kind: 'title',
                content: () => (
                    <div className="title-slide">
                        <p className="eyebrow">{i18n.t('Evaluation metrics · {{metric}}', { metric: metric.name })}</p>
                        <h1>{i18n.t(content.title)}</h1>
                        <p className="title-lede">{i18n.t(content.lede)}</p>
                        <p className="muted">{i18n.t('Shown by default on every evaluation in Chap, next to the other five headline metrics.')}</p>
                    </div>
                ),
            },
            {
                title: content.idea.title,
                part: 0,
                content: () => (
                    <>
                        <Heading kicker={metric.name} title={i18n.t(content.idea.title)} lede={i18n.t(content.idea.lede)} />
                        {content.idea.body}
                    </>
                ),
            },
            {
                title: N_('Try it'),
                part: 0,
                content: () => (
                    <>
                        <Heading kicker={i18n.t('Try it')} title={i18n.t(metric.question)} lede={i18n.t(content.tryIt.lede)} />
                        {content.tryIt.view ?? <MetricPlayground metric={content.metric} unit="week" />}
                    </>
                ),
            },
            {
                title: N_('Configured models compared'),
                part: 1,
                content: () => (
                    <>
                        <Heading
                            kicker={i18n.t('In a backtest')}
                            title={i18n.t('{{metric}} for {{models}} configured models', { metric: metric.name, models: content.backtests.length })}
                            lede={i18n.t(content.backtest.lede)}
                        />
                        <ChapMetricByModel backtests={content.backtests} metric={content.metric} />
                        <p className="note">{content.backtest.note}</p>
                    </>
                ),
            },
            {
                title: content.trap.title,
                part: 1,
                content: () => (
                    <>
                        <Heading kicker={i18n.t('Watch out')} title={i18n.t(content.trap.title)} lede={i18n.t(content.trap.lede)} />
                        {content.trap.body}
                    </>
                ),
            },
            {
                title: N_('Check'),
                part: 2,
                content: () => (
                    <>
                        <Heading kicker={i18n.t('Check')} title={i18n.t('Quick question')} />
                        <Quiz question={content.quiz.question} options={content.quiz.options} />
                    </>
                ),
            },
            {
                title: N_('Take home'),
                part: 2,
                content: () => (
                    <>
                        <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                        <ol className="takeaways">
                            {content.takeaways.map((item, index) => <li key={index}>{translated(item)}</li>)}
                        </ol>
                        <p className="muted">
                            {i18n.t('The scores come from backtests in Chap on simulated weekly dengue cases. The guide “Reading the metrics together” puts all six side by side.')}
                        </p>
                    </>
                ),
            },
        ],
    };
};
