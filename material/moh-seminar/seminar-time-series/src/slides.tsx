import { Heading, Points, SectionSlide, TitleSlide, type Presentation } from '@learning-material/deck';
import { count, DISTRICTS, POINTS, REFERENCES, SCHEMES, YEARS } from './series';
import { AgainstReferences, ClimateFit, DistrictSeries, ErrorsInTime, HoldOutWays } from './slides/SeriesViews';

// The second session before Part 1 of the seminar on models and evaluation. It starts where the first one ended:
// linear regression, now on every district and month of the same real data (the monthly malaria cases of Malawi, see
// series.ts for the source and credits), and what goes wrong when its validation treats the points as independent.
// Only the first part is written so far.

const TITLE = 'From regression to time series models';
const LABEL = 'Preparation 2';
const SUMMARY = 'Why cases over time are different from other data: what goes wrong when every district and month is treated as one more point, and how to validate a model of a time series.';
const PARTS = ['Why time series is different'];

export const presentation: Presentation = {
    slug: 'seminar-time-series',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={`Seminar on models and evaluation · ${LABEL}`} title={TITLE} lede={SUMMARY} parts={PARTS} />,
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={PARTS[0]} question="What changes when the points are months that follow each other?" />,
        },
        {
            title: 'The same data, now every district and month',
            part: 0,
            content: () => (
                <>
                    <Heading title="The same data, now every district and month" lede={`The session before used one point for each malaria season. Here every month of every district is a point: ${count(POINTS)} instead of 17.`} />
                    <DistrictSeries />
                </>
            ),
        },
        {
            title: 'Linear regression on every district and month',
            part: 0,
            content: () => (
                <>
                    <Heading title="Linear regression on every district and month" lede="Training and predicting work as before: the incidence of a month from the rainfall and the temperature of each of the three months before it." />
                    <ClimateFit />
                </>
            ),
        },
        {
            title: 'The errors of one month and the next are alike',
            part: 0,
            content: () => (
                <>
                    <Heading title="The errors of one month and the next are alike" lede="The errors of the same regression, in one district, in the order of time." />
                    <ErrorsInTime />
                </>
            ),
        },
        {
            title: 'Four ways to hold data out give four scores',
            part: 0,
            steps: SCHEMES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Four ways to hold data out give four scores" lede="A more flexible regression, with a level for each district, each month of the year and each year, validated in four ways." />
                    <HoldOutWays step={step} />
                </>
            ),
        },
        {
            title: 'Comparing with simple baseline models',
            part: 0,
            steps: REFERENCES.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title="Comparing with simple baseline models" lede="The two regressions and three baseline models, all judged on the same years." />
                    <AgainstReferences step={step} />
                </>
            ),
        },
        {
            title: 'What this means for validating a model of a time series',
            part: 0,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title="What this means for validating a model of a time series" lede={`${count(POINTS)} points from ${DISTRICTS.length} districts and ${YEARS.length} years are not ${count(POINTS)} independent pieces of evidence.`} />
                    <Points
                        step={step}
                        items={[
                            <><strong>Hold out time, not random points:</strong> train on what came before, predict what came after. In Chap this is backtesting.</>,
                            <><strong>Say how far ahead:</strong> one month ahead and three months ahead are different tasks, so a score needs to say which one it is for.</>,
                            <><strong>Compare with baseline models</strong> that follow a simple rule, such as "the same as the month before", not only with guessing the mean.</>,
                            <><strong>Let the model use the earlier cases:</strong> one month ahead they said more here than rainfall and temperature did.</>,
                        ]}
                    />
                </>
            ),
        },
    ],
};
