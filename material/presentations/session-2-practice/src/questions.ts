import type { QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/**
 * The questions of the Session 2 practice, one set per part. Answers are saved under each `id`, so never reuse an id
 * for a different question: give a rewritten question a new id. The results page (for-trainers/quiz-results) reads
 * these to show the question text next to the totals.
 *
 * The numbers named here are from the saved Chap data, Session 2's saved results and its demos;
 * `__tests__/questions.test.ts` works each of them out again, so a new snapshot that changes one fails the check.
 */
export const QUESTIONS = {
    // Part 1: warm-up -------------------------------------------------------------------------------------------
    midBand: {
        id: 's2p-mid-band',
        question: N_('If the model is honest about how unsure it is, in about how many of every 10 weeks do you expect what was reported to be inside the dark band?'),
        options: [
            { label: N_('About 8'), explanation: N_('That is the light band, the 80% band. The dark band is narrower and holds half of the values.') },
            { label: N_('About 5'), correct: true, explanation: N_('The dark band is the 50% band: it holds half of the values the model thinks could happen, so about half of what is reported should be inside it.') },
            { label: N_('All 10'), explanation: N_('No band is made to hold everything. The dark band holds half of the values the model thinks could happen.') },
        ],
    },
    crpsWideBand: {
        id: 's2p-crps-wide-band',
        question: N_('When does a wider band give a better (lower) CRPS?'),
        options: [
            { label: N_('When what was reported is close to the median'), explanation: N_('Then the narrow band was sure and right, and gets the lower CRPS. A wider band only puts values further from what was reported.') },
            { label: N_('Always: a wide band is the safe choice'), explanation: N_('Move what was reported onto the median: now the narrowest band has the lowest CRPS. A wide band costs when the median is right.') },
            { label: N_('When what was reported is far from the median'), correct: true, explanation: N_('A narrow band far from what was reported was sure and wrong. A wider band said this could happen, and gets the lower CRPS.') },
            { label: N_('Never: a narrow band is always better'), explanation: N_('Move what was reported far from the median: now the wider band has the lower CRPS. Being sure pays only when you are right.') },
        ],
    },

    // Part 2: reading evaluation plots ----------------------------------------------------------------------------
    bandTooNarrow: {
        id: 's2p-band-too-narrow',
        question: N_('The three forecasts have the same median. In which one is the 80% band too narrow?'),
        options: [
            { label: N_('Forecast 1'), explanation: N_('What was reported is outside its light band in 2 of the 12 weeks. That is about what an 80% band should give.') },
            { label: N_('Forecast 2'), explanation: N_('Its band is the widest of the three: what was reported is inside it in all 12 weeks.') },
            { label: N_('Forecast 3'), correct: true, explanation: N_('What was reported is outside its light band in 8 of the 12 weeks. With an 80% band we expect about 2 or 3.') },
        ],
    },
    bandBestCrps: {
        id: 's2p-band-best-crps',
        question: N_('The medians are the same, so the three have the same MAE. Judging from these plots, which one would you expect to get the best CRPS?'),
        options: [
            { label: N_('Forecast 1'), correct: true, explanation: N_('In these 12 weeks its band holds what was reported in 10 of them, and it is much narrower than the band of forecast 2. The next slides have the scores for the whole backtest.') },
            { label: N_('Forecast 2'), explanation: N_('What was reported is inside its band every week, but only because the band is very wide: up to 200 cases in a week where 38 were reported. Most of its values are far from what was reported, and CRPS counts that.') },
            { label: N_('Forecast 3'), explanation: N_('A narrow band scores well only when it is right. Here what was reported is outside it in 8 of the 12 weeks.') },
            { label: N_('All three the same'), explanation: N_('That holds for MAE, which measures from the median only. CRPS measures from every value the model thinks could happen, so the spread counts.') },
        ],
    },
    rowOfWidest: {
        id: 's2p-row-of-widest',
        question: N_('The rows are the configured models behind the three forecasts, in another order. Which row made forecast 2, the one with the widest band?'),
        options: [
            { label: N_('Row A'), explanation: N_('Coverage 35.1%: what was reported was outside the 80% band most of the time. That is the narrow band, forecast 3.') },
            { label: N_('Row B'), correct: true, explanation: N_('The widest band holds what was reported most often: coverage 86.1%. It also has the worst CRPS of the three.') },
            { label: N_('Row C'), explanation: N_('Coverage 62.5% is between the two others, and its CRPS is the best. That is forecast 1.') },
        ],
    },
    coverageAndCrps: {
        id: 's2p-coverage-and-crps',
        question: N_('Row B is the only one that reaches the coverage target of 80%, and it has the worst CRPS of the three. What does that tell you?'),
        options: [
            { label: N_('Reaching the coverage target is not enough on its own'), correct: true, explanation: N_('Row B reaches 80% with a band that is wider than it needs to be, and CRPS counts that. Coverage is a check to do next to CRPS, not a score to choose a model by on its own. Row C is short of the target too, at 62.5%: none of the three has a band that is just right.') },
            { label: N_('CRPS must be wrong about row B'), explanation: N_('Both are right. Coverage counts how often what was reported is inside the band, not how wide the band had to be. CRPS counts the width too.') },
            { label: N_('Coverage and CRPS measure the same thing'), explanation: N_('They do not. Coverage counts how often what was reported is inside the 80% band. CRPS measures how far all the values of the forecast are from what was reported.') },
        ],
    },
    noBandCrps: {
        id: 's2p-no-band-crps',
        question: N_('This configured model gives one number per week and no band. Over the whole backtest its MAE is 14.3. What is its CRPS?'),
        options: [
            { label: N_('14.3, the same as its MAE'), correct: true, explanation: N_('With no spread, CRPS is the distance from that one number to what was reported: the same as MAE. Chap gives 14.3 for both.') },
            { label: N_('Lower than 14.3: CRPS is always lower than MAE'), explanation: N_('Not always. The three configured models with a band all have a CRPS below their MAE of 14.3. With no band there is no spread to take away, and the two are the same.') },
            { label: N_('It cannot be worked out without a band'), explanation: N_('CRPS works for any set of values, also when they are all the same. Then it is the distance to what was reported, as MAE.') },
        ],
    },
    forecastTooHigh: {
        id: 's2p-forecast-too-high',
        question: N_('What is the main problem with this forecast?'),
        options: [
            { label: N_('The band is too narrow'), explanation: N_('What was reported is outside the band in 7 weeks, but always below it, never above. When it is on the same side week after week, the whole forecast is shifted, and a wider band is not the cure.') },
            { label: N_('It is too high'), correct: true, explanation: N_('The median is above what was reported in 10 of the 12 weeks, and in 7 of them what was reported is below the whole light band.') },
            { label: N_('It is too low'), explanation: N_('Only in the two weeks of the peak is the median below what was reported. In the other 10 weeks it is above.') },
            { label: N_('Nothing: the band holds the peak'), explanation: N_('The band holds the peak, but in 7 of the 12 weeks what was reported is below the whole light band.') },
        ],
    },
    provinceWithProblem: {
        id: 's2p-province-problem',
        question: N_('Which province has the clearest problem, and what is it?'),
        options: [
            { label: N_('A: the band is too narrow'), explanation: N_('In province A what was reported is inside the light band in all 12 weeks. If anything, the band is on the wide side.') },
            { label: N_('B: the forecast is too low all the way'), explanation: N_('In province B the median is close to what was reported until the peak in week 33. It is too low for the peak, not all the way.') },
            { label: N_('C: the forecast is too high in most weeks'), correct: true, explanation: N_('In province C what was reported is below the whole light band in 9 of the 12 weeks. The median is around 150 cases in weeks where 30 to 40 were reported.') },
        ],
    },
    scoreAndPlot: {
        id: 's2p-score-and-plot',
        question: N_('Over the whole backtest the model is 34% better than the baseline model on CRPS. The plot for province C shows a clear miss. Is one of them wrong?'),
        options: [
            { label: N_('Yes: the plot, as one plot is too little to go on'), explanation: N_('The plot is right about province C in these 12 weeks. What it cannot tell you is how the model does elsewhere.') },
            { label: N_('No: a model can be better on average and still be far off in one place'), correct: true, explanation: N_('The scores are an average over 18 provinces and 12 splits. They say the model is better overall; the plot says where and when it is off. Metrics to compare, plots to understand.') },
            { label: N_('Yes: the scores, as a model with a miss like this cannot be better'), explanation: N_('It can. The scores are an average over 18 provinces and 12 splits, and the baseline model has its misses too.') },
        ],
    },
    peakInProvinceB: {
        id: 's2p-peak-in-province-b',
        question: N_('Province B: 558 cases were reported in week 33, and the median that week is 316. What does the plot tell you about that week?'),
        options: [
            { label: N_('The median was far too low, but the model showed it was unsure'), correct: true, explanation: N_('The median is more than 200 cases too low, and that counts in MAE. But the 80% band that week goes from about 145 to about 560 cases, with the peak right at its top: the model did not expect the peak, and it did not claim to know.') },
            { label: N_('The model was sure of a quiet week, and was wrong'), explanation: N_('It was wrong about the middle, but it was not sure: the 80% band that week goes from about 145 to about 560 cases.') },
            { label: N_('The forecast was right, as 558 is inside the band'), explanation: N_('Only just: the peak is right at the top of the band. The median, the model’s middle forecast, is more than 200 cases too low.') },
        ],
    },
    checkProvinceC: {
        id: 's2p-check-province-c',
        question: N_('You want to use this model in province C. What would you look at first?'),
        options: [
            { label: N_('The scores once more: 34% better is enough'), explanation: N_('That is the average over all 18 provinces. It does not say how the model does in province C.') },
            { label: N_('More splits for province C, and the baseline model in the same weeks'), correct: true, explanation: N_('One plot is 12 weeks of one split, and one split can be an unlucky one. In these 12 weeks the baseline model’s median was off by 37 cases a week on average in province C, and the model’s by 59: here the baseline model did better.') },
            { label: N_('The other provinces: C is only one of 18'), explanation: N_('The other provinces do not tell you how the model does in province C, and that is where you want to use it.') },
        ],
    },

    // Part 3: comparing with the baseline model -------------------------------------------------------------------
    betterThanBaseline: {
        id: 's2p-better-than-baseline',
        question: N_('In the CRPS column, how many of the seven other configured models are better than the baseline model?'),
        options: [
            { label: '2', explanation: N_('Count the green cells in the CRPS column: there are three. One of them is a shifted variant of the baseline model itself.') },
            { label: '3', correct: true, explanation: N_('Three are green in the CRPS column: mstl_arima:laos_weekly, mstl_multistep_model:lao_weekly_ocs and configurable_baseline_model:biased_under. The other four are red: worse than the baseline model.') },
            { label: '4', explanation: N_('Four are red, which is worse than the baseline model. Three are green.') },
            { label: N_('All 7'), explanation: N_('Four of them are red in the CRPS column: worse than the baseline model.') },
        ],
    },
    greenAndRed: {
        id: 's2p-green-and-red',
        question: N_('configurable_baseline_model:biased_under is green on CRPS and red on coverage. What does that mean?'),
        options: [
            { label: N_('A higher CRPS than the baseline model, and coverage closer to the target'), explanation: N_('Green is better than the baseline model. For CRPS lower is better, so green means a lower CRPS. Red on coverage means further from the 80% target.') },
            { label: N_('A lower CRPS than the baseline model, and no coverage to compare'), explanation: N_('Red is worse than the baseline model, not missing: its coverage is 3.6 points further from the 80% target.') },
            { label: N_('A lower CRPS than the baseline model, and coverage further from the target'), correct: true, explanation: N_('CRPS: 9.7 against the baseline model’s 10.8, which the table shows as +10.8%. Coverage: 58.9% against 62.5%, which is 3.6 points further from 80%. A model can be better on one metric and worse on another.') },
        ],
    },
    coverageOnTarget: {
        id: 's2p-coverage-on-target',
        question: N_('The coverage target is 80%. The baseline model has 70% and a configured model has 90%. What does Chap show for the configured model?'),
        options: [
            { label: N_('20 points closer to the target'), explanation: N_('Chap does not count how far above the target a model is: 80% or more is on target. The baseline model is 10 points short, the configured model 0.') },
            { label: N_('10 points closer to the target'), correct: true, explanation: N_('The baseline model is 10 points short of 80%. 90% is above the target, so it counts as on target: 0 points short. 10 − 0 = 10 points closer.') },
            { label: N_('0: both are 10 points from the target'), explanation: N_('Only coverage below the target counts as short. 90% is on target, and the baseline model is 10 points short.') },
        ],
    },

    // Part 4: overfitting -----------------------------------------------------------------------------------------
    bestPastMonths: {
        id: 's2p-best-past-months',
        question: N_('With how many past months is the model closest on the held-out year?'),
        options: [
            { label: '1', explanation: N_('With 1 past month the model is off by about 28 cases on the held-out year. With 9 it is closer: about 20.') },
            { label: '9', correct: true, explanation: N_('With 9 past months it is off by about 20 cases on the held-out year. With 18 it is off by about 9 on the training years and about 99 on the held-out year: it has learned the training years by heart. That is overfitting.') },
            { label: '18', explanation: N_('With 18 past months the model fits the training years best, off by about 9 cases. On the held-out year it is off by about 99. That is overfitting.') },
        ],
    },
    pickOnTestYear: {
        id: 's2p-pick-on-test-year',
        question: N_('The ring marks the settings with the smallest miss on the validation year, 2024. How far off are those settings on the test year, 2025?'),
        options: [
            { label: N_('About as far off as on 2024'), explanation: N_('Read the line with the ring under the maps: off by about 11 cases on 2024 and about 35 on 2025.') },
            { label: N_('About half as far off as on 2024'), explanation: N_('It goes the other way: off by about 11 cases on 2024 and about 35 on 2025.') },
            { label: N_('About three times as far off as on 2024'), correct: true, explanation: N_('Off by about 11 cases on 2024 and about 35 on 2025. Of 128 pairs of settings it was the best on the validation year and number 124 on the test year: it was lucky on 2024.') },
        ],
    },
    fairestNumber: {
        id: 's2p-fairest-number',
        question: N_('You used the validation year to choose the settings. Which number says most about how they will do on new data?'),
        options: [
            { label: N_('The miss on the training years'), explanation: N_('The model was fitted to those years. A model can fit them very well and still forecast badly.') },
            { label: N_('The miss on the validation year'), explanation: N_('That year was used to choose. The best of 128 pairs of settings has often also been lucky there, so its miss looks smaller than it is.') },
            { label: N_('The miss on the test year'), correct: true, explanation: N_('The test year was not used to fit the model and not to choose the settings, so nothing was tuned to it. It is still only one year: the fairest of the three numbers, not a sure one.') },
        ],
    },

    // Part 5: trying many models ----------------------------------------------------------------------------------
    winnersYearAfter: {
        id: 's2p-winners-year-after',
        question: N_('The winners of 1997 and of 1998 were both better than the model with no shift that year. How did they do the year after?'),
        options: [
            { label: N_('One was much worse than no shift, the other was the best again'), correct: true, explanation: N_('1997: 3.2% better on its own year, 12.9% worse the year after. 1998: 5.2% better, then 4.7% better. On their own year the two looked alike: nothing there said which one would hold.') },
            { label: N_('Both were still better than no shift'), explanation: N_('The 1998 winner was: 4.7% better in 1999. The 1997 winner was 12.9% worse than no shift in 1998.') },
            { label: N_('Both were worse than no shift'), explanation: N_('The 1997 winner was: 12.9% worse in 1998. The 1998 winner was the best again in 1999, 4.7% better than no shift.') },
        ],
    },
    gapInLaos: {
        id: 's2p-gap-in-laos',
        question: N_('In Laos, what happens to the shaded gap between the two lines as more models are in the evaluation?'),
        options: [
            { label: N_('It grows'), correct: true, explanation: N_('With 2 models the pick looks about 2 points better on the validation year than it is the next year. With 7 models it is about 5 points: here the validation year overstates the pick more, the more models there are to choose from.') },
            { label: N_('It stays about the same'), explanation: N_('Compare the two ends: about 2 points between the lines with 2 models, about 5 with 7.') },
            { label: N_('It shrinks'), explanation: N_('It goes the other way: about 2 points between the lines with 2 models, about 5 with 7.') },
        ],
    },
    pickGetsBetter: {
        id: 's2p-pick-gets-better',
        question: N_('The line for the next year also goes up with more models. What does that tell you?'),
        options: [
            { label: N_('The pick gets better, but by less than the validation year says'), correct: true, explanation: N_('In Laos the pick is about 3% better than the baseline model the next year with 2 models, and about 11% with 7. On the validation year it looks like 16% with 7.') },
            { label: N_('More models make the pick worse the year after'), explanation: N_('The pick gets better: the line for the next year goes up. What gets worse is how much the validation year overstates it.') },
            { label: N_('The validation year gives a fair picture of the pick'), explanation: N_('The line for the validation year is above the line for the next year all the way: the pick always looks better than it is.') },
        ],
    },
    oneOfThirty: {
        id: 's2p-one-of-thirty',
        question: N_('You have tried 30 configured models. One is 3% better than the baseline model on CRPS; the others are about the same or worse. How much do you trust the 3%?'),
        options: [
            { label: N_('Not much yet: the best of 30 has likely also been lucky'), correct: true, explanation: N_('With 30 tries, one model a little ahead is what luck alone can give, so its score is likely to be too optimistic. See if it is still ahead on data that was not used to choose it.') },
            { label: N_('Fully: a backtest is a fair picture of a model'), explanation: N_('It is a fair picture of one model. The best of 30 has often also been lucky, so its score is likely to be too optimistic.') },
            { label: N_('Not at all, until more models have been tried'), explanation: N_('Trying more models does not help: with enough tries, one will look clearly better by chance. That is the risky case.') },
        ],
    },
} satisfies Record<string, QuizQuestion>;

/** The last question: free text, read by the trainers before the next session. */
export const OPEN_QUESTION = {
    id: 's2p-most-unclear',
    question: N_('What was most unclear in Session 2, or in these questions?'),
};

export const ALL_QUESTIONS: QuizQuestion[] = Object.values(QUESTIONS);
/** Every question answers may have been saved under, for the results page. */
export const RESULT_QUESTIONS: QuizQuestion[] = ALL_QUESTIONS;
