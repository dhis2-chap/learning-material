import { Callout, Goals, Heading, i18n, N_, Points, Quiz, rich, reuseSlides, SectionSlide, Takeaways, takeSlides, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { latestForecast } from '@learning-material/slides';
import { chap } from './chap-data';
import { ForecastByWeek } from './slides/ForecastByWeek';
import { trainedAgain, trainingAndPredicting } from './slides/training';

// Part 1 of the seminar on models and evaluation. The model terms and the package-to-forecast demo are taken from the
// autumn webinars (Session 1 and 2); training and predicting, the forecast read period by period and the slides on
// forecasting several periods ahead are this deck's own, on the Chap forecast saved with it (src/data/chap.json).
// Decisions from a forecast are Part 2 (seminar-decisions), evaluation Part 3, baselines and many models Part 4.

const TITLE = N_('Models and probabilistic forecasts');
const LABEL = N_('Part 1');
const SUMMARY = N_('What a model is in Chap: training, training again and predicting, and forecasts that give a range of values several periods ahead.');
const PARTS = [N_('What a model is'), N_('Probabilistic forecasts'), N_('Forecasting several periods ahead')];

type Slide = Presentation['slides'][number];

const section = (part: number, question: string): Slide => ({
    title: PARTS[part],
    kind: 'section',
    part,
    content: () => <SectionSlide part={part} of={PARTS.length} title={i18n.t(PARTS[part])} question={i18n.t(question)} />,
});

/** How many periods the saved forecast covers, and what a period is in it ("12 weeks"). */
const FORECAST_PERIODS = chap.data.forecast.prediction.periods;
const PERIOD = chap.data.setup.periodType === 'week' ? 'week' : chap.data.setup.periodType === 'month' ? 'month' : 'period';
/** The text for the forecast's kind of period: each is a whole sentence, so translators get it whole. */
const byPeriod = (week: string, month: string, period: string) => (PERIOD === 'week' ? week : PERIOD === 'month' ? month : period);

export const presentation: Presentation = {
    slug: 'seminar-models',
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
            title: N_('What you will be able to do'),
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading kicker={i18n.t('Part 1 of 4')} title={i18n.t('By the end of this part you can…')} />
                    <Goals
                        step={step}
                        items={[
                            rich(i18n.t('Say what a <strong>modeling package</strong>, a <strong>configured model</strong> and a <strong>trained model</strong> are, and when a model is trained again.')),
                            rich(i18n.t('Read a <strong>probabilistic forecast</strong>: the median, the 50% band and the 80% band.')),
                            rich(i18n.t('Explain what it means that one forecast covers <strong>several periods ahead</strong>.')),
                        ]}
                    />
                </>
            ),
        },

        // Part 1: what a model is, and training, training again and predicting --------------------------------------
        section(0, N_('When someone says “the model”, which thing do they mean?')),
        // The four stages in one picture (Session 2), then the demo and the hidden steps (Session 1). No data in these.
        ...takeSlides(session2, ['The model terms in one picture'], 0),
        ...takeSlides(session1, ['Demo: from package to forecast', 'The steps you do not see'], 0),
        trainingAndPredicting,
        trainedAgain,
        {
            title: N_('Check: training'),
            part: 0,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('Which model made the forecast?')} />
                    <Quiz
                        question={i18n.t('Last month you made a forecast in Chap. This month new case numbers have come in, and you ask for a new forecast with the same configured model. What happens?')}
                        options={[
                            { label: i18n.t('The trained model from last month is used again, as it was'), explanation: i18n.t('No. Chap trains the configured model again when it makes a new forecast.') },
                            { label: i18n.t('The configured model is trained again, on all the data including the new numbers, and then predicts'), correct: true, explanation: i18n.t('Yes. The configured model is the same, the trained model is new.') },
                            { label: i18n.t('You have to configure the model again first'), explanation: i18n.t('No. The choices in the configured model stay the same. Only the training is done again.') },
                        ]}
                    />
                </>
            ),
        },

        // Part 2: a forecast is many possible values ---------------------------------------------------------------
        section(1, N_('Why does a forecast give a band and not one number?')),
        {
            title: N_('A forecast is not one number'),
            part: 1,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('A forecast is not one number')} lede={i18n.t('Nobody can know next month’s cases exactly.')} />
                    <Points
                        step={step}
                        items={[
                            rich(i18n.t('<strong>One number hides how sure the model is.</strong> “40 cases” can mean “almost certainly between 35 and 45” or “anything from 5 to 200”.')),
                            rich(i18n.t('<strong>A probabilistic forecast gives many possible values</strong> for each period: numbers of cases the model thinks could happen.')),
                            rich(i18n.t('<strong>A plot shows them as a median and bands.</strong> Where the model is unsure, the bands are wide.')),
                            rich(i18n.t('<strong>Chap requires this of every model.</strong>')),
                        ]}
                    />
                </>
            ),
        },
        // Session 2's slide on what the bands mean: points per week, then the bands that hold 8 of 10 and half of them.
        // Its forecast is invented (it says so on the slide); see the report on custom data for this deck.
        ...takeSlides(session2, ['Reading the bands'], 1),
        // A forecast from Chap, as the Modeling App draws it (the slide library, this deck's snapshot).
        ...reuseSlides([latestForecast], 1),
        {
            title: N_('Demo: reading one week of the forecast'),
            part: 1,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={byPeriod(i18n.t('Reading one week of the forecast'), i18n.t('Reading one month of the forecast'), i18n.t('Reading one period of the forecast'))}
                        lede={byPeriod(
                            i18n.t('The same forecast, one column per week. Pick a week and say what the forecast tells you about it.'),
                            i18n.t('The same forecast, one column per month. Pick a month and say what the forecast tells you about it.'),
                            i18n.t('The same forecast, one column per period. Pick a period and say what the forecast tells you about it.'),
                        )}
                    />
                    <ForecastByWeek focus="values" />
                </>
            ),
        },
        {
            title: N_('Check: the 80% band'),
            part: 1,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('What does the band say?')} />
                    <Quiz
                        question={i18n.t('For one week, a forecast has a median of 20 cases and an 80% band from 10 to 45. Which statement is right?')}
                        options={[
                            { label: i18n.t('There will be 20 cases'), explanation: i18n.t('No. 20 is the middle of the possible values: half of them are below, half above.') },
                            { label: i18n.t('There cannot be more than 45 cases'), explanation: i18n.t('No. 1 in 10 possible values is above the 80% band.') },
                            { label: i18n.t('8 of every 10 possible values are between 10 and 45'), correct: true, explanation: i18n.t('Yes. And 1 in 10 is below 10, 1 in 10 above 45.') },
                        ]}
                    />
                </>
            ),
        },

        // Part 3: several periods ahead ----------------------------------------------------------------------------
        section(2, N_('How far ahead does one forecast look?')),
        {
            title: N_('One forecast, several periods ahead'),
            part: 2,
            steps: 3,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('One forecast, several periods ahead')} lede={i18n.t('A forecast is made at one time, for more than one period.')} />
                    <Points
                        step={step}
                        items={[
                            rich(
                                byPeriod(
                                    i18n.t('<strong>Each period ahead has its own possible values</strong>: its own median and its own bands. 1 week ahead and 3 weeks ahead are separate answers.'),
                                    i18n.t('<strong>Each period ahead has its own possible values</strong>: its own median and its own bands. 1 month ahead and 3 months ahead are separate answers.'),
                                    i18n.t('<strong>Each period ahead has its own possible values</strong>: its own median and its own bands. 1 period ahead and 3 periods ahead are separate answers.'),
                                ),
                            ),
                            rich(
                                byPeriod(
                                    i18n.t('<strong>Further ahead gives more time to act.</strong> Ordering supplies or planning a campaign takes longer than one week.'),
                                    i18n.t('<strong>Further ahead gives more time to act.</strong> Ordering supplies or planning a campaign takes longer than one month.'),
                                    i18n.t('<strong>Further ahead gives more time to act.</strong> Ordering supplies or planning a campaign takes longer than one period.'),
                                ),
                            ),
                            rich(i18n.t('<strong>Further ahead is usually harder.</strong> More can happen between now and then that the model cannot know.')),
                            rich(
                                byPeriod(
                                    i18n.t('<strong>When you use a forecast, say how far ahead it is.</strong> “The forecast for week 3” means little without “made 1 week before” or “made 3 weeks before”.'),
                                    i18n.t('<strong>When you use a forecast, say how far ahead it is.</strong> “The forecast for month 3” means little without “made 1 month before” or “made 3 months before”.'),
                                    i18n.t('<strong>When you use a forecast, say how far ahead it is.</strong> “The forecast for period 3” means little without “made 1 period before” or “made 3 periods before”.'),
                                ),
                            ),
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Demo: near and far in one forecast'),
            part: 2,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Demo')}
                        title={i18n.t('Near and far in one forecast')}
                        lede={byPeriod(
                            i18n.t('This forecast covers {{count}} weeks. Pick a week and compare it with the first one.', {
                                count: FORECAST_PERIODS,
                                defaultValue: 'This forecast covers {{count}} week. Pick a week and compare it with the first one.',
                                defaultValue_plural: 'This forecast covers {{count}} weeks. Pick a week and compare it with the first one.',
                            }),
                            i18n.t('This forecast covers {{count}} months. Pick a month and compare it with the first one.', {
                                count: FORECAST_PERIODS,
                                defaultValue: 'This forecast covers {{count}} month. Pick a month and compare it with the first one.',
                                defaultValue_plural: 'This forecast covers {{count}} months. Pick a month and compare it with the first one.',
                            }),
                            i18n.t('This forecast covers {{count}} periods. Pick a period and compare it with the first one.', {
                                count: FORECAST_PERIODS,
                                defaultValue: 'This forecast covers {{count}} period. Pick a period and compare it with the first one.',
                                defaultValue_plural: 'This forecast covers {{count}} periods. Pick a period and compare it with the first one.',
                            }),
                        )}
                    />
                    <ForecastByWeek focus="horizon" />
                </>
            ),
        },
        {
            title: N_('How far ahead Chap forecasts'),
            part: 2,
            steps: 2,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('How far ahead Chap forecasts')} lede={i18n.t('You choose the number of periods.')} />
                    <Points
                        step={step}
                        items={[
                            rich(
                                byPeriod(
                                    i18n.t('<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} weeks.', {
                                        count: FORECAST_PERIODS,
                                        defaultValue: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} week.',
                                        defaultValue_plural: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} weeks.',
                                    }),
                                    i18n.t('<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} months.', {
                                        count: FORECAST_PERIODS,
                                        defaultValue: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} month.',
                                        defaultValue_plural: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} months.',
                                    }),
                                    i18n.t('<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} periods.', {
                                        count: FORECAST_PERIODS,
                                        defaultValue: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} period.',
                                        defaultValue_plural: '<strong>In a forecast</strong> you choose how many periods ahead Chap forecasts. The forecast on the last slide was made for {{count}} periods.',
                                    }),
                                ),
                            ),
                            rich(i18n.t('<strong>In a backtest</strong> the model forecasts the same number of periods ahead from every pretended now-point. Chap’s default is 12 periods for weekly data and 3 for monthly data.')),
                            rich(i18n.t('<strong>A wider band further ahead is not guaranteed.</strong> The band shows how unsure the model says it is. Whether it is right, near and far ahead, is what an evaluation must show.')),
                        ]}
                    />
                    <div style={{ marginTop: 20 }} className={step < 2 ? 'reveal-hidden' : undefined} aria-hidden={step < 2 || undefined}>
                        <Callout>
                            <p>{i18n.t('Evaluate a model as far ahead as you plan to use its forecasts. Part 3 of the seminar is about evaluation.')}</p>
                        </Callout>
                    </div>
                </>
            ),
        },
        {
            title: N_('Check: periods ahead'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Quick check')} title={i18n.t('Two forecasts for the same month')} />
                    <Quiz
                        question={i18n.t('A forecast made in March covers April, May and June. A forecast made in May also covers June. Which statement is right?')}
                        options={[
                            { label: i18n.t('The two forecasts for June should be the same'), explanation: i18n.t('No. The forecast made in May has seen two more months of data, and is made 1 month ahead, not 3.') },
                            { label: i18n.t('They are two different forecasts for June: one made 3 months ahead, one made 1 month ahead'), correct: true, explanation: i18n.t('Yes. That is why we say how far ahead a forecast was made.') },
                            { label: i18n.t('Only the forecast made in May is a real forecast'), explanation: i18n.t('No. Both are forecasts. The one made in March gave more time to act.') },
                        ]}
                    />
                </>
            ),
        },
        {
            title: N_('Take home'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways
                        items={[
                            i18n.t('“The model” can be a modeling package, a configured model or a trained model. The trained model makes the forecast.'),
                            i18n.t('Chap trains the configured model again for every new forecast. A backtest trains once unless you ask for more.'),
                            i18n.t('A forecast is many possible values for each period. Read the median together with the 50% and 80% bands.'),
                            i18n.t('One forecast covers several periods ahead. Always say how far ahead.'),
                            i18n.t('Next, Part 2: how to make decisions from a forecast like this.'),
                        ]}
                    />
                </>
            ),
        },
    ],
};
