import type { QuizOption, QuizQuestion } from '@learning-material/deck';
import { N_ } from '@learning-material/deck/i18n';

/** A question of the quiz. With `many`, more than one option is right and the participant tries each of them. */
export interface PreparationQuestion extends QuizQuestion {
    many?: boolean;
}

export interface QuizSection {
    title: string;
    questions: PreparationQuestion[];
}

/**
 * The questions, one set per part. Answers are saved under each `id`, so never reuse an id for a different question:
 * give a rewritten question a new id. The results page (for-trainers/quiz-results) reads them to show the
 * question text next to the totals.
 */
const PARTS: QuizSection[] = [
    {
        title: N_('Statistics and machine learning'),
        questions: [
            {
                id: 'regression-task',
                question: N_('What defines a regression task?'),
                options: [
                    { label: N_('Predicting a category, such as “outbreak” or “no outbreak”, from some covariates'), explanation: N_('Predicting a category is classification.') },
                    { label: N_('Predicting a number, such as the number of cases, from some covariates'), correct: true, explanation: N_('The outcome is a number, and the covariates are what the model predicts it from.') },
                    { label: N_('Sorting observations into groups without knowing the outcome'), explanation: N_('That is clustering. In regression the outcome is known in the training data.') },
                    { label: N_('Describing a dataset by its mean and standard deviation'), explanation: N_('That describes the data. Regression predicts an outcome from covariates.') },
                ],
            },
            {
                id: 'classification-task',
                question: N_('What defines a classification task?'),
                options: [
                    { label: N_('Predicting a number from some covariates'), explanation: N_('Predicting a number is regression.') },
                    { label: N_('Finding which covariates are most correlated with each other'), explanation: N_('That looks at the covariates only. Classification predicts an outcome.') },
                    { label: N_('Predicting a category (sometimes one of only two) from some covariates'), correct: true, explanation: N_('The outcome is a category, such as “outbreak” or “no outbreak”.') },
                    { label: N_('Putting the observations in order from smallest to largest'), explanation: N_('That is sorting. Classification predicts which category an observation belongs to.') },
                ],
            },
            {
                id: 'training-a-model',
                question: N_('What do we mean by training a model?'),
                options: [
                    { label: N_('Adjusting the model’s parameters to a dataset, so that the model learns from it'), correct: true, explanation: N_('Training finds the parameter values that fit the data best.') },
                    { label: N_('Using the model to predict the outcome for new data'), explanation: N_('That is predicting. It comes after training.') },
                    { label: N_('Measuring how wrong the model’s predictions are'), explanation: N_('That is evaluating the model.') },
                    { label: N_('Removing errors and missing values from the data'), explanation: N_('That is cleaning the data, which is done before training.') },
                ],
            },
            {
                id: 'predicting-with-a-model',
                question: N_('What do we mean by predicting with a model?'),
                options: [
                    { label: N_('Adjusting the model’s parameters to a dataset'), explanation: N_('That is training.') },
                    { label: N_('Comparing two models to see which is better'), explanation: N_('That is comparing models. Each of them has to predict first.') },
                    { label: N_('Checking that the dataset has no missing values'), explanation: N_('That is checking the data.') },
                    { label: N_('Letting the trained model give its prediction of the outcome (y) for an input (X)'), correct: true, explanation: N_('The model takes the covariates X and gives its prediction of the outcome y.') },
                ],
            },
            {
                id: 'how-well-a-model-works',
                question: N_('How do we see how well a model works?'),
                options: [
                    { label: N_('We look at how well it fits the data it was trained on'), explanation: N_('A model can fit its training data closely and still predict new data badly.') },
                    { label: N_('We compare its predictions with the outcomes in data it has not seen during training'), correct: true, explanation: N_('When the model is used, it predicts for data it has never seen.') },
                    { label: N_('We count how many parameters it has'), explanation: N_('More parameters make a model more flexible, not better.') },
                    { label: N_('We measure how long it took to train'), explanation: N_('The training time says nothing about how good the predictions are.') },
                ],
            },
            {
                id: 'overfitting',
                question: N_('What is overfitting?'),
                options: [
                    { label: N_('The model is too simple to capture the pattern in the data'), explanation: N_('That is the opposite, underfitting.') },
                    { label: N_('The model is trained on more data than it needs'), explanation: N_('More data usually makes overfitting less likely.') },
                    { label: N_('The model learns random patterns in the training data that do not carry over to new data'), correct: true, explanation: N_('The model then fits its training data well and predicts new data worse.') },
                    { label: N_('The model takes too long to train'), explanation: N_('Overfitting is about what the model learns, not how long it takes.') },
                ],
            },
        ],
    },
    {
        title: N_('Mathematics'),
        questions: [
            {
                id: 'log-transform',
                question: N_('What happens when we log-transform a variable?'),
                options: [
                    { label: N_('Equal ratios become equal steps: 10 to 20 is the same step as 1,000 to 2,000'), correct: true, explanation: N_('Multiplication becomes addition: the log of a product is the sum of the logs.') },
                    { label: N_('The order of the values is reversed'), explanation: N_('The order stays the same: a larger value has a larger logarithm.') },
                    { label: N_('All values become whole numbers'), explanation: N_('Most logarithms are not whole numbers.') },
                    { label: N_('Negative values become positive'), explanation: N_('The logarithm is only defined for positive values.') },
                ],
            },
            {
                id: 'median-and-mean',
                question: N_('What is the difference between the median and the mean?'),
                options: [
                    { label: N_('The mean is always larger than the median'), explanation: N_('It can be larger, smaller or the same.') },
                    { label: N_('The median can only be found for whole numbers'), explanation: N_('The median is the middle value of any set of numbers.') },
                    { label: N_('The median changes with the unit of measurement, the mean does not'), explanation: N_('Both change with the unit in the same way.') },
                    { label: N_('A few extreme values can move the mean a lot, but hardly move the median'), correct: true, explanation: N_('The median is the middle value, so it does not matter how far away the largest values are.') },
                ],
            },
        ],
    },
    {
        title: N_('Time series'),
        questions: [
            {
                id: 'time-series-difference',
                question: N_('What is the main difference between time series modeling and classical regression or classification?'),
                options: [
                    { label: N_('A time series always has more data'), explanation: N_('A time series can be short or long.') },
                    { label: N_('Values close in time are alike (they are autocorrelated), so the observations are not independent'), correct: true, explanation: N_('Classical regression and classification treat each observation as independent of the others.') },
                    { label: N_('A time series has no covariates'), explanation: N_('A time series can have covariates, such as rainfall and temperature.') },
                    { label: N_('The outcome of a time series is always a count'), explanation: N_('It can be any number, such as a temperature.') },
                ],
            },
            {
                id: 'autocorrelation-in-training',
                many: true,
                question: N_('Which of these are ways to deal with autocorrelation when training a model?'),
                options: [
                    { label: N_('Using a model made for time series'), correct: true, explanation: N_('Such a model describes how a value depends on the values before it.') },
                    { label: N_('Adding a random effect over time (a latent Gaussian process, such as a random walk): a hidden effect that changes gradually'), correct: true, explanation: N_('The hidden effect carries what periods close to each other have in common.') },
                    { label: N_('Adding lagged cases: earlier values of the outcome used as inputs'), correct: true, explanation: N_('The model can then learn how the outcome depends on its own past.') },
                    { label: N_('Shuffling the rows before training'), explanation: N_('A model that treats the rows as independent gives the same result in any order. The dependence is still there.') },
                ],
            },
            {
                id: 'classical-time-series-models',
                many: true,
                question: N_('Which of these are classical time series models?'),
                options: [
                    { label: N_('ETS'), correct: true, explanation: N_('ETS forecasts from a level, a trend and a season, and gives recent values the most weight.') },
                    { label: N_('Random forest'), explanation: N_('A random forest is a machine learning model for regression and classification in general.') },
                    { label: N_('ARIMA'), correct: true, explanation: N_('ARIMA forecasts a value from earlier values and earlier errors.') },
                    { label: N_('SARIMAX'), correct: true, explanation: N_('SARIMAX is ARIMA with a season and covariates.') },
                ],
            },
            {
                id: 'autocorrelation-when-evaluating',
                question: N_('Which of these is a way to deal with autocorrelation when evaluating a model?'),
                options: [
                    { label: N_('Splitting the observations at random into training and test data'), explanation: N_('A test point then has neighbours in time in the training data, which makes the model look better than it is.') },
                    { label: N_('Backtesting: forecasting from several dates in the past, using only what came before each date'), correct: true, explanation: N_('This is how the model is used: it knows the past and forecasts the future.') },
                    { label: N_('Evaluating the model on the data it was trained on'), explanation: N_('That says how well the model fits, not how well it forecasts.') },
                ],
            },
        ],
    },
    {
        title: N_('Computer science'),
        questions: [
            {
                id: 'interface-meaning',
                question: N_('What does “interface” mean in computer science?'),
                options: [
                    { label: N_('Only the screens and buttons that a user sees'), explanation: N_('That is a user interface, which is one kind of interface. Programs have interfaces to each other too.') },
                    { label: N_('An agreed way for two parts of a system to work together: what one can ask for, and what it gets back'), correct: true, explanation: N_('The two parts only need to agree on the interface, not on how each works inside.') },
                    { label: N_('The programming language a program is written in'), explanation: N_('Two programs in different languages can use the same interface.') },
                    { label: N_('The computer that a program runs on'), explanation: N_('That is the hardware.') },
                ],
            },
            {
                id: 'interface-role',
                question: N_('What is the main role of an interface?'),
                options: [
                    { label: N_('To make the code run faster'), explanation: N_('An interface does not change the speed.') },
                    { label: N_('To store the data'), explanation: N_('That is the role of a database or a file.') },
                    { label: N_('To hide how something works inside, so it can be used without knowing the details'), correct: true, explanation: N_('You only need to know what to ask for and what comes back.') },
                    { label: N_('To keep the data secret'), explanation: N_('That is the role of access control and encryption.') },
                ],
            },
            {
                id: 'machine-learning-interface',
                question: N_('Which of these describes the classical machine learning interface, as in scikit-learn (sklearn)?'),
                options: [
                    { label: N_('SELECT … FROM … WHERE …'), explanation: N_('That is SQL, the interface to a database.') },
                    { label: N_('GET and POST'), explanation: N_('Those are requests to a web server.') },
                    { label: N_('open(), read(), close()'), explanation: N_('That is the interface to a file.') },
                    { label: N_('fit(X, y) to train, then predict(X) to predict'), correct: true, explanation: N_('The regression and classification models in scikit-learn are all trained with fit and predict with predict.') },
                ],
            },
            {
                id: 'shared-interface',
                question: N_('Why is it useful that all models have the same interface?'),
                options: [
                    { label: N_('One model can be replaced by another without changing the code around it'), correct: true, explanation: N_('The code that trains, predicts and evaluates is then the same for every model.') },
                    { label: N_('All models then give the same predictions'), explanation: N_('The models are called in the same way, but each predicts in its own way.') },
                    { label: N_('The models no longer need to be trained'), explanation: N_('Each model still has to be trained. The interface only says how to start the training.') },
                    { label: N_('The models then need less data'), explanation: N_('The interface does not change how much data a model needs.') },
                ],
            },
        ],
    },
];

/** The last option of every question, so that nobody has to guess. */
const DO_NOT_KNOW: QuizOption = {
    label: N_('I don’t know'),
    unsure: true,
    explanation: N_('Thank you, that is useful for us to know. Go on to the next question.'),
};

export const SECTIONS: QuizSection[] = PARTS.map(section => ({
    ...section,
    questions: section.questions.map(question => ({ ...question, options: [...question.options, DO_NOT_KNOW] })),
}));

/**
 * Two questions to write an answer to, asked before the quiz. The results page lists what was written, with that of
 * `CLOSING_QUESTION`; `help` is the line under the question.
 */
export const OPEN_QUESTIONS = [
    {
        id: 'use-of-forecasts',
        question: N_('How will you use forecasts in your work?'),
        heading: N_('Your work'),
        help: N_('Optional. A word or a sentence is enough. Do not write names or private details.'),
    },
    {
        id: 'background',
        question: N_('What is your background?'),
        heading: N_('Your background'),
        help: N_('For example your role and what you studied. Do not write names or private details.'),
    },
];

/** Asked after the two questions above. They have no right answer: the results page shows them as polls. */
const yesOrNo = (id: string, question: string, heading: string): QuizQuestion & { heading: string } => ({
    id,
    question,
    heading,
    options: [
        { label: N_('Yes'), unsure: true, explanation: N_('Thank you.') },
        { label: N_('No'), unsure: true, explanation: N_('Thank you.') },
    ],
});
export const POLL_QUESTIONS = [
    yesOrNo('knows-ai-model', N_('Do you know what an AI model is?'), N_('AI models')),
    yesOrNo('heard-of-chap', N_('Have you heard about Chap before?'), N_('Chap before the seminar')),
];

/** The last slide, after the quiz. */
export const CLOSING_QUESTION = {
    id: 'goal',
    question: N_('What is your goal for this seminar?'),
    help: N_('Optional. A word or a sentence is enough. Do not write names or private details.'),
};

export const ALL_QUESTIONS: PreparationQuestion[] = SECTIONS.flatMap(section => section.questions);
