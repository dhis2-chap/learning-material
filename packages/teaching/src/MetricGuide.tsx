import type { ReactNode } from 'react';
import { Heading, Quiz, type Presentation, type QuizOption } from '@learning-material/deck';
import type { ChapBacktestScores } from '@learning-material/data';
import { ChapMetricByModel } from './ChapMetricViews';
import { metricById, type MetricId } from './metrics';
import { MetricPlayground } from './MetricViews';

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

export const METRIC_GUIDE_PARTS = ['The idea', 'In a backtest', 'Check'];

/** A seven-slide guide to one metric, the same shape for all six, so they read as a set. */
export const metricGuide = (content: MetricGuideContent): Presentation => {
    const metric = metricById(content.metric);
    return {
        slug: content.slug,
        label: 'Metric guide',
        title: content.title,
        parts: METRIC_GUIDE_PARTS,
        slides: [
            {
                title: content.title,
                kind: 'title',
                content: () => (
                    <div className="title-slide">
                        <p className="eyebrow">Evaluation metrics · {metric.name}</p>
                        <h1>{content.title}</h1>
                        <p className="title-lede">{content.lede}</p>
                        <p className="muted">Shown by default on every evaluation in Chap, next to the other five headline metrics.</p>
                    </div>
                ),
            },
            {
                title: content.idea.title,
                part: 0,
                content: () => (
                    <>
                        <Heading kicker={metric.name} title={content.idea.title} lede={content.idea.lede} />
                        {content.idea.body}
                    </>
                ),
            },
            {
                title: 'Try it',
                part: 0,
                content: () => (
                    <>
                        <Heading kicker="Try it" title={metric.question} lede={content.tryIt.lede} />
                        {content.tryIt.view ?? <MetricPlayground metric={content.metric} unit="week" />}
                    </>
                ),
            },
            {
                title: 'Configured models compared',
                part: 1,
                content: () => (
                    <>
                        <Heading kicker="In a backtest" title={`${metric.name} for ${content.backtests.length} configured models`} lede={content.backtest.lede} />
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
                        <Heading kicker="Watch out" title={content.trap.title} lede={content.trap.lede} />
                        {content.trap.body}
                    </>
                ),
            },
            {
                title: 'Check',
                part: 2,
                content: () => (
                    <>
                        <Heading kicker="Check" title="Quick question" />
                        <Quiz question={content.quiz.question} options={content.quiz.options} />
                    </>
                ),
            },
            {
                title: 'Take home',
                part: 2,
                content: () => (
                    <>
                        <Heading kicker="Summary" title="Take home" />
                        <ol className="takeaways">
                            {content.takeaways.map((item, index) => <li key={index}>{item}</li>)}
                        </ol>
                        <p className="muted">
                            The scores come from backtests in Chap on simulated weekly dengue cases. The guide “Reading the
                            metrics together” puts all six side by side.
                        </p>
                    </>
                ),
            },
        ],
    };
};
