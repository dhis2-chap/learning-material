import './slides.css';
import { BaselineCheck } from '@chap-blocks/ui';
import { Heading, i18n, N_, Points, rich, SectionSlide, takeSlides, Takeaways, TitleSlide, type Presentation } from '@learning-material/deck';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { chap } from './chap-data';
import { laterDrop, lateReporting, monitorFirst, pipelineChange } from './whatCanGoWrong';

// Part 5 of the seminar: from an evaluated model to routine forecasts. Promoting a model to a prediction setup, what
// can go wrong once it predicts (./whatCanGoWrong.tsx), and monitoring. What it says about prediction setups is from chap-core (`PredictionSetup` in
// chap_core/database/tables.py, and chap_core/services/prediction_monitoring_service.py for monitoring) and the
// terminology. The Modeling App says "Create prediction setup", not "promote"; the coverage check is its Coverage 10-90
// metric (aim: 0.8). The baseline check beside the points is the Modeling App's (`BaselineCheck` from chap-blocks), on
// the prediction setup's own evaluation in this deck's snapshot (`baselineCheck` in chap-data.ts).

const TITLE = N_('From an evaluated model to routine forecasts');
const LABEL = N_('Part 5');
const SUMMARY = N_('How a model that passed its evaluation is put into routine use in DHIS2, and followed once it is in use.');
const PARTS = [N_('Putting a model into use'), N_('What can go wrong'), N_('Monitoring')];

const PROMOTING = [
    N_('<strong>Check first:</strong> the model beats the baseline model on the metric for your decision, and its Coverage 10-90 is close to 0.8: about 8 in 10 reported values fell inside its 80% band.'),
    N_('<strong>Create a prediction setup from the evaluation:</strong> it keeps the evaluation’s configured model, org units and data sources, so the forecasts come from the model that was evaluated.'),
    N_('<strong>Optional:</strong> a signal policy that turns each forecast into signals for someone to review, and the DHIS2 data elements the forecasts are written to.'),
    N_('<strong>Run it</strong> by hand, or on a schedule. Scheduling is experimental and needs the separate Chap scheduler, which a system administrator sets up.'),
    N_('<strong>Follow it:</strong> once the cases are reported, monitoring scores each run against a baseline model, next to how the model did in its evaluation.'),
];

const WRONG = [
    N_('<strong>We tried too many models,</strong> and the best one was just lucky in the evaluation.'),
    N_('<strong>Cases come in too late,</strong> so the forecasts are made from incomplete data.'),
    N_('<strong>Something in the data pipeline is wrong,</strong> so the model gets data unlike the data it was evaluated on.'),
];

const TAKE_HOME = [
    N_('A prediction setup puts the evaluated configured model into routine use.'),
    N_('Many problems show up in the first runs, so monitor a new prediction setup for a while before anyone acts on its forecasts.'),
    N_('Keep following it: performance can drop later when the data or the disease changes.'),
];

export const presentation: Presentation = {
    slug: 'seminar-routine-use',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => <TitleSlide eyebrow={i18n.t(LABEL)} title={i18n.t(TITLE)} lede={i18n.t(SUMMARY)} parts={PARTS.map(part => i18n.t(part))} />,
        },
        {
            title: PARTS[0],
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t(PARTS[0])} question={i18n.t('How does an evaluated model start making the forecasts we use?')} />,
        },
        {
            title: N_('From an evaluation to a prediction setup'),
            part: 0,
            steps: PROMOTING.length - 1,
            content: ({ step }) => (
                <>
                    <Heading
                        title={i18n.t('From an evaluation to a prediction setup')}
                        lede={i18n.t('When an evaluation shows that a model is good enough for the decision, a prediction setup puts it into routine use.')}
                    />
                    <div className="split split-wide">
                        <Points step={step} items={PROMOTING.map(text => <>{rich(i18n.t(text))}</>)} />
                        <div className="routine-check">
                            <BaselineCheck
                                baselineName={chap.data.baselineCheck.baseline}
                                metricName={chap.data.baselineCheck.metric.name}
                                improvement={chap.data.baselineCheck.improvement ?? undefined}
                                isRatio={chap.data.baselineCheck.metric.comparisonOp === 'skill_ratio'}
                            />
                            <p className="routine-check-source">
                                {i18n.t('The check in the Modeling App, for the model of the prediction setup on Chap’s demo server (simulated weekly dengue).')}
                            </p>
                        </div>
                    </div>
                </>
            ),
        },
        {
            title: PARTS[1],
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t(PARTS[1])} question={i18n.t('Why can a model that passed its evaluation still give poor forecasts?')} />,
        },
        {
            title: N_('Three things that can go wrong'),
            part: 1,
            steps: WRONG.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('Three things that can go wrong')} lede={i18n.t('The evaluation said the model is good enough, but its forecasts are not.')} />
                    <Points step={step} items={WRONG.map(text => <>{rich(i18n.t(text))}</>)} />
                </>
            ),
        },
        ...takeSlides(session2, ['The best model, one year later'], 1),
        lateReporting,
        pipelineChange,
        {
            title: PARTS[2],
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={i18n.t(PARTS[2])} question={i18n.t('How do we see that a model in use gives poor forecasts?')} />,
        },
        monitorFirst,
        laterDrop,
        {
            title: N_('Take home'),
            part: 2,
            content: () => (
                <>
                    <Heading kicker={i18n.t('Summary')} title={i18n.t('Take home')} />
                    <Takeaways items={TAKE_HOME.map(text => i18n.t(text))} />
                </>
            ),
        },
    ],
};
