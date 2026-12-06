import './testSet.css';
import { Callout, Heading, i18n, N_, Points, rich, type Slide } from '@learning-material/deck';

// The obvious way to see the selection bias, before the slide on how Chap estimates it: set the newest data aside,
// never look at it while choosing, and score only the picked model on it. Then what that costs. A drawing with no
// data in it: ten years of a dataset, the last two held out.

const TITLE = N_('A separate test set');
const YEARS = 10;
const HELD = 2;
const DRAWBACKS = [
    N_('<strong>Less data to pick the model on.</strong> And the newest years, which are most like the future, are the ones you set aside.'),
    N_('<strong>A small test set gives a noisy score.</strong> One or two seasons can be a good or a bad year for every model.'),
    N_('<strong>It works once.</strong> If you look at the test score and then pick or change models again, you have picked on the test set too. Its score then has the same selection bias.'),
];
const hide = (hidden: boolean) => (hidden ? ' reveal-hidden' : '');

export const separateTestSet: Slide = {
    title: TITLE,
    part: 1,
    steps: 2 + DRAWBACKS.length,
    content: ({ step }) => (
        <>
            <Heading title={i18n.t(TITLE)} lede={i18n.t('The obvious way to see the selection bias: set the newest data aside before you start.')} />
            <div className="test-set-row" role="img" aria-label={step >= 1 ? i18n.t('A dataset of {{years}} years, the last {{held}} set aside as a test set', { years: YEARS, held: HELD }) : i18n.t('A dataset of {{years}} years, all used in the evaluation', { years: YEARS })}>
                {Array.from({ length: YEARS }, (_, index) => (
                    <span key={index} className={step >= 1 && index >= YEARS - HELD ? 'test-set-year test-set-held' : 'test-set-year'} />
                ))}
            </div>
            <p className="test-set-ends"><span>{i18n.t('oldest data')}</span><span>{i18n.t('newest data')}</span></p>
            <div className="test-set-labels">
                <span>
                    <strong>{i18n.t('Evaluation')}</strong>
                    {i18n.t('Score all the models here and pick the best.')}
                </span>
                <span className={`test-set-label-held${hide(step < 1)}`} aria-hidden={step < 1 || undefined}>
                    <strong>{i18n.t('Test set')}</strong>
                    {i18n.t('Only the model you picked, once.')}
                </span>
            </div>
            <div className={`test-set-points${hide(step < 2)}`} aria-hidden={step < 2 || undefined}>
                <Points items={DRAWBACKS.map(item => rich(i18n.t(item)))} step={step - 2} />
            </div>
            <div className={`test-set-callout${hide(step < 2 + DRAWBACKS.length)}`} aria-hidden={step < 2 + DRAWBACKS.length || undefined}>
                <Callout>
                    <p>{i18n.t('Could we instead estimate it from the data we already have?')}</p>
                </Callout>
            </div>
        </>
    ),
};
