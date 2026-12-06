import './readingBands.css';
import { useMemo } from 'react';
import { Heading, i18n, N_, rich, type Slide } from '@learning-material/deck';
import { ForecastChart } from './forecastChart';
import { bandsView, SAMPLES_PER_WEEK } from './readingBands.data';

// What the 80% band means, on an invented forecast (see readingBands.data.ts): first the possible values per week as
// points, then the band that holds 8 of every 10 of them, then the band that holds half, then what was reported as a line. One text at a time under the plot. Prepares the idea of
// coverage without naming the metric.

const ReadingBands = ({ step }: { step: number }) => {
    const view = useMemo(() => bandsView(), []);
    return (
        <>
            <Heading title={i18n.t('Reading the bands')} lede={i18n.t('An invented forecast for {{weeks}} weeks, to show what the band means.', { weeks: view.weeks.length })} />
            <div className="reading-bands">
                <ForecastChart view={view} height={340} show={{ samples: true, wide: step >= 1, median: step >= 1, mid: step >= 2, reported: step >= 3, misses: step >= 3 }} />
                <div className="reading-bands-text">
                    <p className={step === 0 ? undefined : 'reveal-hidden'} aria-hidden={step !== 0 || undefined}>{rich(i18n.t('<strong>A model does not give one number.</strong> Each blue point is a number of cases the model thinks could happen that week: here {{samples}} per week.', { samples: SAMPLES_PER_WEEK }))}</p>
                    <p className={step === 1 ? undefined : 'reveal-hidden'} aria-hidden={step !== 1 || undefined}>{rich(i18n.t('<strong>The 80% band</strong> (light) is drawn so that 8 of every 10 points are inside it: {{inside}} of {{samples}} here. It is wide where the model is unsure.', { inside: view.samplesInside, samples: view.samples }))}</p>
                    <p className={step === 2 ? undefined : 'reveal-hidden'} aria-hidden={step !== 2 || undefined}>{rich(i18n.t('<strong>The 50% band</strong> (dark) holds half of the points: {{inside}} of {{samples}}. The line is the median.', { inside: view.samplesInsideMid, samples: view.samples }))}</p>
                    <p className={step === 3 ? undefined : 'reveal-hidden'} aria-hidden={step !== 3 || undefined}>{rich(i18n.t('<strong>What was reported</strong> (orange) is inside the light band in {{inside}} of {{weeks}} weeks. If the model is honest about how unsure it is, we expect about 8 in 10.', { inside: view.reportedInside, weeks: view.weeks.length }))}</p>
                </div>
            </div>
        </>
    );
};

export const readingBands: Slide = {
    title: N_('Reading the bands'),
    part: 0,
    steps: 3,
    content: ({ step }) => <ReadingBands step={step} />,
};
