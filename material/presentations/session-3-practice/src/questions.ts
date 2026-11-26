import type { QuizQuestion } from '@learning-material/deck';

/**
 * The questions of the Session 3 practice. Answers are saved under each `id`, so never reuse an id for a different
 * question: give a rewritten question a new id.
 *
 * The first task is one evaluation followed from the table to what you report, with a question per step. The numbers
 * named here are from the saved Chap data; `__tests__/questions.test.ts` works each of them out again, so a new
 * snapshot that changes one fails the check.
 */
export const QUESTIONS = {
    // Task 1: pick a configured model ---------------------------------------------------------------------------
    scoreAlone: {
        id: 's3p-score-alone',
        question: 'The best configured model in the table, mstl_arima:laos_weekly, has a CRPS of 6.9. Is that a good score?',
        options: [
            { label: 'Yes: a CRPS under 10 is good', explanation: 'CRPS has no fixed limit for what is good. It is in the unit of the data, cases per week here, so it is higher where there are more cases.' },
            { label: 'No: a good model has a CRPS close to 0', explanation: 'A CRPS of 0 would mean that every forecast was exactly right, with no band around it. No model gets there. What counts is whether the model beats the baseline model.' },
            { label: 'You cannot tell from 6.9 alone. Next to the baseline model’s 10.8 it is good: 36% better', correct: true, explanation: 'A score says something only next to another score on the same data. The baseline model is the simple rule a model has to beat, and this one beats it clearly.' },
        ],
    },
    otherEvaluation: {
        id: 's3p-other-evaluation',
        question: 'A colleague has a ninth configured model. It was evaluated last year, on other provinces and with 6 split points, and got a CRPS of 6.1. That is lower than 6.9. Is it the better model?',
        options: [
            { label: 'You cannot say. Evaluate it on the same data and split points as the others', correct: true, explanation: 'Scores can be compared only when every model forecast the same provinces and the same weeks. Run the ninth model in this evaluation, next to the baseline model.' },
            { label: 'Yes: a lower CRPS is better', explanation: 'Only when the scores are from the same evaluation. Other provinces can have fewer cases, and that alone gives a lower CRPS.' },
            { label: 'No: 6 split points are too few, so it is the worse model', explanation: 'Fewer split points make a score less certain, not worse. It may be a good model. This score cannot tell you.' },
        ],
    },
    plotsAdd: {
        id: 's3p-plots-add',
        question: 'The table says mstl_arima:laos_weekly is 36% better than the baseline model. What do these plots add?',
        options: [
            { label: 'They show that the table is wrong: in province B the baseline model is closer', explanation: 'Both are right. The table is an average over 18 provinces and 12 split points. This is one forecast in two provinces. A model can be better on average and still miss somewhere.' },
            { label: 'Nothing: the score already says everything the plots show', explanation: 'A score is one number for all provinces and weeks. It cannot show that a model is too high in one province.' },
            { label: 'They show where the model is weak in : in province B it forecasts too high', correct: true, explanation: 'In province B what was reported is below the model’s light band in 7 of the 12 weeks, and the baseline model’s median is closer. The average hides this. In province A the model does well: what was reported is inside its light band in 10 of the 12 weeks, against 6 for the baseline model. Before you use the model in province B, look at more of its split points there.' },
        ],
    },
    whereBiasMatters: {
        id: 's3p-bias-comes-from',
        question: 'You pick the best of the eight: 36% better than the baseline model. The next one is 34% better. Where do you think most of the selection bias comes from?',
        options: [
            { label: 'There is none: eight models are too few', explanation: 'Selection bias is there as soon as you pick the best of several. More models make it larger, but a few are enough to have some.' },
            { label: 'From the top two being close: luck can decide which one comes first', correct: true, explanation: 'The bias comes from the models that could have come first. When two are this close, the evaluation does not tell you which of them is really better, and the one that comes first had some luck. Against the baseline model the gap is much larger: part of the 36% may be luck, but a gap that large is unlikely to be only luck.' },
            { label: 'From the four models that are worse than the baseline model', explanation: 'A model that far behind almost never comes first, however lucky it is, so it adds very little to the bias. The bias comes from the models that are close to the best.' },
        ],
    },
    whatToReport: {
        id: 's3p-what-to-report',
        question: 'You go on with mstl_arima:laos_weekly. What do you tell your colleagues about it?',
        options: [
            { label: '“It is 36% better than the baseline model in the evaluation. Expect a little less on new data. It was too high in province B, so we keep checking it once it is in use.”', correct: true, explanation: 'Report the score you expect on new data, not the score in the evaluation. Say where the model looked weak (here in one plot for province B), and monitor it once it is in use.' },
            { label: '“It is 36% better than the baseline model, also on new data.”', explanation: 'The 36% is the score of the best of eight in this evaluation, so it is a little optimistic. Expect somewhat less on new data.' },
            { label: '“An evaluation cannot be trusted, so we stay with the baseline model.”', explanation: 'The score of the best model is optimistic, but the evaluation still tells you a lot. A model this far ahead of the baseline model on the same data is very likely still better after the selection bias is subtracted.' },
        ],
    },
} satisfies Record<string, QuizQuestion>;

/** Every question, in the order they are asked. */
export const ALL_QUESTIONS: QuizQuestion[] = Object.values(QUESTIONS);
