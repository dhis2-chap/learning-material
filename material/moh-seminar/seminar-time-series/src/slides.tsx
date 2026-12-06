import { Heading, i18n, N_, Points, rich, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { count, DISTRICTS, POINTS, REFERENCES, SCHEMES, YEARS } from './series';
import { AgainstReferences, ClimateFit, DistrictSeries, ErrorsInTime, HoldOutWays } from './slides/SeriesViews';

// The second session before Part 1 of the seminar on models and evaluation. It starts where the first one ended:
// linear regression, now on every district and month of the same real data (the monthly malaria cases of Malawi, see
// series.ts for the source and credits), and what goes wrong when its validation treats the points as independent.
// Only the first part is written so far.

const TITLE = N_('From regression to time series models');
const LABEL = N_('Preparation 2');
const SUMMARY = N_('Why cases over time are different from other data: what goes wrong when every district and month is treated as one more point, and how to validate a model of a time series.');
const PARTS = [N_('Why time series is different')];

export const presentation: Presentation = {
    slug: 'seminar-time-series',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t('Seminar on models and evaluation · {{label}}', { label: i18n.t(LABEL) })} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} question={i18n.t('What changes when the points are months that follow each other?')} />,
        },
        {
            title: N_('The same data, now every district and month'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('The same data, now every district and month')} lede={i18n.t('The session before used one point for each malaria season. Here every month of every district is a point: {{points}} instead of 17.', { points: count(POINTS) })} />
                    <DistrictSeries />
                </>
            ),
        },
        {
            title: N_('Linear regression on every district and month'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('Linear regression on every district and month')} lede={i18n.t('Training and predicting work as before: the incidence of a month from the rainfall and the temperature of each of the three months before it.')} />
                    <ClimateFit />
                </>
            ),
        },
        {
            title: N_('The errors of one month and the next are alike'),
            part: 0,
            content: () => (
                <>
                    <Heading title={i18n.t('The errors of one month and the next are alike')} lede={i18n.t('The errors of the same regression, in one district, in the order of time.')} />
                    <ErrorsInTime />
                </>
            ),
        },
        {
            title: N_('Four ways to hold data out give four scores'),
            part: 0,
            steps: SCHEMES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Four ways to hold data out give four scores')} lede={i18n.t('A more flexible regression, with a level for each district, each month of the year and each year, validated in four ways.')} />
                    <HoldOutWays step={step} />
                </>
            ),
        },
        {
            title: N_('Comparing with simple baseline models'),
            part: 0,
            steps: REFERENCES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Comparing with simple baseline models')} lede={i18n.t('The two regressions and three baseline models, all judged on the same years.')} />
                    <AgainstReferences step={step} />
                </>
            ),
        },
        {
            title: N_('What this means for validating a model of a time series'),
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('What this means for validating a model of a time series')} lede={i18n.t('{{points}} points from {{districts}} districts and {{years}} years are not {{points}} independent pieces of evidence.', { points: count(POINTS), districts: DISTRICTS.length, years: YEARS.length })} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>Hold out time, not random points:</strong> train on what came before, predict what came after. In Chap this is backtesting.')),
                            rich(i18n.t('<strong>Say how far ahead:</strong> one month ahead and three months ahead are different tasks, so a score needs to say which one it is for.')),
                            rich(i18n.t('<strong>Compare with baseline models</strong> that follow a simple rule, such as "the same as the month before", not only with guessing the mean.')),
                            rich(i18n.t('<strong>Let the model use the earlier cases:</strong> one month ahead they said more here than rainfall and temperature did.')),
                        ]}
                    />
                </>
            ),
        },
    ],
};
