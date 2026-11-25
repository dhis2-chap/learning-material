import type { QuizQuestion } from '@learning-material/deck';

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
        question: 'If the model is honest about how unsure it is, in about how many of every 10 weeks do you expect what was reported to be inside the dark band?',
        options: [
            { label: 'About 8', explanation: 'That is the light band, the 80% band. The dark band is narrower and holds half of the values.' },
            { label: 'About 5', correct: true, explanation: 'The dark band is the 50% band: it holds half of the values the model thinks could happen, so about half of what is reported should be inside it.' },
            { label: 'All 10', explanation: 'No band is made to hold everything. The dark band holds half of the values the model thinks could happen.' },
        ],
    },
    crpsWideBand: {
        id: 's2p-crps-wide-band',
        question: 'When does a wider band give a better (lower) CRPS?',
        options: [
            { label: 'When what was reported is close to the median', explanation: 'Then the narrow band was sure and right, and gets the lower CRPS. A wider band only puts values further from what was reported.' },
            { label: 'Always: a wide band is the safe choice', explanation: 'Move what was reported onto the median: now the narrowest band has the lowest CRPS. A wide band costs when the median is right.' },
            { label: 'When what was reported is far from the median', correct: true, explanation: 'A narrow band far from what was reported was sure and wrong. A wider band said this could happen, and gets the lower CRPS.' },
            { label: 'Never: a narrow band is always better', explanation: 'Move what was reported far from the median: now the wider band has the lower CRPS. Being sure pays only when you are right.' },
        ],
    },

    // Part 2: reading evaluation plots ----------------------------------------------------------------------------
    bandTooNarrow: {
        id: 's2p-band-too-narrow',
        question: 'The three forecasts have the same median. In which one is the 80% band too narrow?',
        options: [
            { label: 'Forecast 1', explanation: 'What was reported is outside its light band in 2 of the 12 weeks. That is about what an 80% band should give.' },
            { label: 'Forecast 2', explanation: 'Its band is the widest of the three: what was reported is inside it in all 12 weeks.' },
            { label: 'Forecast 3', correct: true, explanation: 'What was reported is outside its light band in 8 of the 12 weeks. With an 80% band we expect about 2 or 3.' },
        ],
    },
    bandBestCrps: {
        id: 's2p-band-best-crps',
        question: 'The medians are the same, so the three have the same MAE. Judging from these plots, which one would you expect to get the best CRPS?',
        options: [
            { label: 'Forecast 1', correct: true, explanation: 'In these 12 weeks its band holds what was reported in 10 of them, and it is much narrower than the band of forecast 2. The next slides have the scores for the whole backtest.' },
            { label: 'Forecast 2', explanation: 'What was reported is inside its band every week, but only because the band is very wide: up to 200 cases in a week where 38 were reported. Most of its values are far from what was reported, and CRPS counts that.' },
            { label: 'Forecast 3', explanation: 'A narrow band scores well only when it is right. Here what was reported is outside it in 8 of the 12 weeks.' },
            { label: 'All three the same', explanation: 'That holds for MAE, which measures from the median only. CRPS measures from every value the model thinks could happen, so the spread counts.' },
        ],
    },
    rowOfWidest: {
        id: 's2p-row-of-widest',
        question: 'The rows are the configured models behind the three forecasts, in another order. Which row made forecast 2, the one with the widest band?',
        options: [
            { label: 'Row A', explanation: 'Coverage 35.1%: what was reported was outside the 80% band most of the time. That is the narrow band, forecast 3.' },
            { label: 'Row B', correct: true, explanation: 'The widest band holds what was reported most often: coverage 86.1%. It also has the worst CRPS of the three.' },
            { label: 'Row C', explanation: 'Coverage 62.5% is between the two others, and its CRPS is the best. That is forecast 1.' },
        ],
    },
    coverageAndCrps: {
        id: 's2p-coverage-and-crps',
        question: 'Row B is the only one that reaches the coverage target of 80%, and it has the worst CRPS of the three. What does that tell you?',
        options: [
            { label: 'Reaching the coverage target is not enough on its own', correct: true, explanation: 'Row B reaches 80% with a band that is wider than it needs to be, and CRPS counts that. Coverage is a check to do next to CRPS, not a score to choose a model by on its own. Row C is short of the target too, at 62.5%: none of the three has a band that is just right.' },
            { label: 'CRPS must be wrong about row B', explanation: 'Both are right. Coverage counts how often what was reported is inside the band, not how wide the band had to be. CRPS counts the width too.' },
            { label: 'Coverage and CRPS measure the same thing', explanation: 'They do not. Coverage counts how often what was reported is inside the 80% band. CRPS measures how far all the values of the forecast are from what was reported.' },
        ],
    },
    noBandCrps: {
        id: 's2p-no-band-crps',
        question: 'This configured model gives one number per week and no band. Over the whole backtest its MAE is 14.3. What is its CRPS?',
        options: [
            { label: '14.3, the same as its MAE', correct: true, explanation: 'With no spread, CRPS is the distance from that one number to what was reported: the same as MAE. Chap gives 14.3 for both.' },
            { label: 'Lower than 14.3: CRPS is always lower than MAE', explanation: 'Not always. The three configured models with a band all have a CRPS below their MAE of 14.3. With no band there is no spread to take away, and the two are the same.' },
            { label: 'It cannot be worked out without a band', explanation: 'CRPS works for any set of values, also when they are all the same. Then it is the distance to what was reported, as MAE.' },
        ],
    },
    forecastTooHigh: {
        id: 's2p-forecast-too-high',
        question: 'What is the main problem with this forecast?',
        options: [
            { label: 'The band is too narrow', explanation: 'What was reported is outside the band in 7 weeks, but always below it, never above. When it is on the same side week after week, the whole forecast is shifted, and a wider band is not the cure.' },
            { label: 'It is too high', correct: true, explanation: 'The median is above what was reported in 10 of the 12 weeks, and in 7 of them what was reported is below the whole light band.' },
            { label: 'It is too low', explanation: 'Only in the two weeks of the peak is the median below what was reported. In the other 10 weeks it is above.' },
            { label: 'Nothing: the band holds the peak', explanation: 'The band holds the peak, but in 7 of the 12 weeks what was reported is below the whole light band.' },
        ],
    },
    provinceWithProblem: {
        id: 's2p-province-problem',
        question: 'Which province has the clearest problem, and what is it?',
        options: [
            { label: 'A: the band is too narrow', explanation: 'In province A what was reported is inside the light band in all 12 weeks. If anything, the band is on the wide side.' },
            { label: 'B: the forecast is too low all the way', explanation: 'In province B the median is close to what was reported until the peak in week 33. It is too low for the peak, not all the way.' },
            { label: 'C: the forecast is too high in most weeks', correct: true, explanation: 'In province C what was reported is below the whole light band in 9 of the 12 weeks. The median is around 150 cases in weeks where 30 to 40 were reported.' },
        ],
    },
    scoreAndPlot: {
        id: 's2p-score-and-plot',
        question: 'Over the whole backtest the model is 34% better than the baseline model on CRPS. The plot for province C shows a clear miss. Is one of them wrong?',
        options: [
            { label: 'Yes: the plot, as one plot is too little to go on', explanation: 'The plot is right about province C in these 12 weeks. What it cannot tell you is how the model does elsewhere.' },
            { label: 'No: a model can be better on average and still be far off in one place', correct: true, explanation: 'The scores are an average over 18 provinces and 12 splits. They say the model is better overall; the plot says where and when it is off. Metrics to compare, plots to understand.' },
            { label: 'Yes: the scores, as a model with a miss like this cannot be better', explanation: 'It can. The scores are an average over 18 provinces and 12 splits, and the baseline model has its misses too.' },
        ],
    },
    peakInProvinceB: {
        id: 's2p-peak-in-province-b',
        question: 'Province B: 558 cases were reported in week 33, and the median that week is 316. What does the plot tell you about that week?',
        options: [
            { label: 'The median was far too low, but the model showed it was unsure', correct: true, explanation: 'The median is more than 200 cases too low, and that counts in MAE. But the 80% band that week goes from about 145 to about 560 cases, with the peak right at its top: the model did not expect the peak, and it did not claim to know.' },
            { label: 'The model was sure of a quiet week, and was wrong', explanation: 'It was wrong about the middle, but it was not sure: the 80% band that week goes from about 145 to about 560 cases.' },
            { label: 'The forecast was right, as 558 is inside the band', explanation: 'Only just: the peak is right at the top of the band. The median, the model’s middle forecast, is more than 200 cases too low.' },
        ],
    },
    checkProvinceC: {
        id: 's2p-check-province-c',
        question: 'You want to use this model in province C. What would you look at first?',
        options: [
            { label: 'The scores once more: 34% better is enough', explanation: 'That is the average over all 18 provinces. It does not say how the model does in province C.' },
            { label: 'More splits for province C, and the baseline model in the same weeks', correct: true, explanation: 'One plot is 12 weeks of one split, and one split can be an unlucky one. In these 12 weeks the baseline model’s median was off by 37 cases a week on average in province C, and the model’s by 59: here the baseline model did better.' },
            { label: 'The other provinces: C is only one of 18', explanation: 'The other provinces do not tell you how the model does in province C, and that is where you want to use it.' },
        ],
    },

    // Part 3: comparing with the baseline model -------------------------------------------------------------------
    betterThanBaseline: {
        id: 's2p-better-than-baseline',
        question: 'In the CRPS column, how many of the seven other configured models are better than the baseline model?',
        options: [
            { label: '2', explanation: 'Count the green cells in the CRPS column: there are three. One of them is a shifted variant of the baseline model itself.' },
            { label: '3', correct: true, explanation: 'Three are green in the CRPS column: mstl_arima:laos_weekly, mstl_multistep_model:lao_weekly_ocs and configurable_baseline_model:biased_under. The other four are red: worse than the baseline model.' },
            { label: '4', explanation: 'Four are red, which is worse than the baseline model. Three are green.' },
            { label: 'All 7', explanation: 'Four of them are red in the CRPS column: worse than the baseline model.' },
        ],
    },
    greenAndRed: {
        id: 's2p-green-and-red',
        question: 'configurable_baseline_model:biased_under is green on CRPS and red on coverage. What does that mean?',
        options: [
            { label: 'A higher CRPS than the baseline model, and coverage closer to the target', explanation: 'Green is better than the baseline model. For CRPS lower is better, so green means a lower CRPS. Red on coverage means further from the 80% target.' },
            { label: 'A lower CRPS than the baseline model, and no coverage to compare', explanation: 'Red is worse than the baseline model, not missing: its coverage is 3.6 points further from the 80% target.' },
            { label: 'A lower CRPS than the baseline model, and coverage further from the target', correct: true, explanation: 'CRPS: 9.7 against the baseline model’s 10.8, which the table shows as +10.8%. Coverage: 58.9% against 62.5%, which is 3.6 points further from 80%. A model can be better on one metric and worse on another.' },
        ],
    },
    coverageOnTarget: {
        id: 's2p-coverage-on-target',
        question: 'The coverage target is 80%. The baseline model has 70% and a configured model has 90%. What does Chap show for the configured model?',
        options: [
            { label: '20 points closer to the target', explanation: 'Chap does not count how far above the target a model is: 80% or more is on target. The baseline model is 10 points short, the configured model 0.' },
            { label: '10 points closer to the target', correct: true, explanation: 'The baseline model is 10 points short of 80%. 90% is above the target, so it counts as on target: 0 points short. 10 − 0 = 10 points closer.' },
            { label: '0: both are 10 points from the target', explanation: 'Only coverage below the target counts as short. 90% is on target, and the baseline model is 10 points short.' },
        ],
    },

    // Part 4: overfitting -----------------------------------------------------------------------------------------
    bestPastMonths: {
        id: 's2p-best-past-months',
        question: 'With how many past months is the model closest on the held-out year?',
        options: [
            { label: '1', explanation: 'With 1 past month the model is off by about 28 cases on the held-out year. With 9 it is closer: about 20.' },
            { label: '9', correct: true, explanation: 'With 9 past months it is off by about 20 cases on the held-out year. With 18 it is off by about 9 on the training years and about 99 on the held-out year: it has learned the training years by heart. That is overfitting.' },
            { label: '18', explanation: 'With 18 past months the model fits the training years best, off by about 9 cases. On the held-out year it is off by about 99. That is overfitting.' },
        ],
    },
    pickOnTestYear: {
        id: 's2p-pick-on-test-year',
        question: 'The ring marks the settings with the smallest miss on the validation year, 2024. How far off are those settings on the test year, 2025?',
        options: [
            { label: 'About as far off as on 2024', explanation: 'Read the line with the ring under the maps: off by about 11 cases on 2024 and about 35 on 2025.' },
            { label: 'About half as far off as on 2024', explanation: 'It goes the other way: off by about 11 cases on 2024 and about 35 on 2025.' },
            { label: 'About three times as far off as on 2024', correct: true, explanation: 'Off by about 11 cases on 2024 and about 35 on 2025. Of 128 pairs of settings it was the best on the validation year and number 124 on the test year: it was lucky on 2024.' },
        ],
    },
    fairestNumber: {
        id: 's2p-fairest-number',
        question: 'You used the validation year to choose the settings. Which number says most about how they will do on new data?',
        options: [
            { label: 'The miss on the training years', explanation: 'The model was fitted to those years. A model can fit them very well and still forecast badly.' },
            { label: 'The miss on the validation year', explanation: 'That year was used to choose. The best of 128 pairs of settings has often also been lucky there, so its miss looks smaller than it is.' },
            { label: 'The miss on the test year', correct: true, explanation: 'The test year was not used to fit the model and not to choose the settings, so nothing was tuned to it. It is still only one year: the fairest of the three numbers, not a sure one.' },
        ],
    },

    // Part 5: trying many models ----------------------------------------------------------------------------------
    winnersYearAfter: {
        id: 's2p-winners-year-after',
        question: 'The winners of 1997 and of 1998 were both better than the model with no shift that year. How did they do the year after?',
        options: [
            { label: 'One was much worse than no shift, the other was the best again', correct: true, explanation: '1997: 3.2% better on its own year, 12.9% worse the year after. 1998: 5.2% better, then 4.7% better. On their own year the two looked alike: nothing there said which one would hold.' },
            { label: 'Both were still better than no shift', explanation: 'The 1998 winner was: 4.7% better in 1999. The 1997 winner was 12.9% worse than no shift in 1998.' },
            { label: 'Both were worse than no shift', explanation: 'The 1997 winner was: 12.9% worse in 1998. The 1998 winner was the best again in 1999, 4.7% better than no shift.' },
        ],
    },
    gapInLaos: {
        id: 's2p-gap-in-laos',
        question: 'In Laos, what happens to the shaded gap between the two lines as more models are in the evaluation?',
        options: [
            { label: 'It grows', correct: true, explanation: 'With 2 models the pick looks about 2 points better on the validation year than it is the next year. With 7 models it is about 5 points: here the validation year overstates the pick more, the more models there are to choose from.' },
            { label: 'It stays about the same', explanation: 'Compare the two ends: about 2 points between the lines with 2 models, about 5 with 7.' },
            { label: 'It shrinks', explanation: 'It goes the other way: about 2 points between the lines with 2 models, about 5 with 7.' },
        ],
    },
    pickGetsBetter: {
        id: 's2p-pick-gets-better',
        question: 'The line for the next year also goes up with more models. What does that tell you?',
        options: [
            { label: 'The pick gets better, but by less than the validation year says', correct: true, explanation: 'In Laos the pick is about 3% better than the baseline model the next year with 2 models, and about 11% with 7. On the validation year it looks like 16% with 7.' },
            { label: 'More models make the pick worse the year after', explanation: 'The pick gets better: the line for the next year goes up. What gets worse is how much the validation year overstates it.' },
            { label: 'The validation year gives a fair picture of the pick', explanation: 'The line for the validation year is above the line for the next year all the way: the pick always looks better than it is.' },
        ],
    },
    oneOfThirty: {
        id: 's2p-one-of-thirty',
        question: 'You have tried 30 configured models. One is 3% better than the baseline model on CRPS; the others are about the same or worse. How much do you trust the 3%?',
        options: [
            { label: 'Not much yet: the best of 30 has likely also been lucky', correct: true, explanation: 'With 30 tries, one model a little ahead is what luck alone can give, so its score is likely to be too optimistic. See if it is still ahead on data that was not used to choose it.' },
            { label: 'Fully: a backtest is a fair picture of a model', explanation: 'It is a fair picture of one model. The best of 30 has often also been lucky, so its score is likely to be too optimistic.' },
            { label: 'Not at all, until more models have been tried', explanation: 'Trying more models does not help: with enough tries, one will look clearly better by chance. That is the risky case.' },
        ],
    },
} satisfies Record<string, QuizQuestion>;

/** The last question: free text, read by the trainers before the next session. */
export const OPEN_QUESTION = {
    id: 's2p-most-unclear',
    question: 'What was most unclear in Session 2, or in these questions?',
};

export const ALL_QUESTIONS: QuizQuestion[] = Object.values(QUESTIONS);
/** Every question answers may have been saved under, for the results page. */
export const RESULT_QUESTIONS: QuizQuestion[] = ALL_QUESTIONS;
