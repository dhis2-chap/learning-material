import './slides.css';
import {
    Heading, i18n, LiveJoin, LiveJoinedCount, LivePoll, N_, Note, Points, rich, SectionSlide,
    takeSlides, TitleSlide, useExporting, type Presentation, type Slide,
} from '@learning-material/deck';
import { presentation as session1 } from '@learning-material/session-1/slides';
import { presentation as session2 } from '@learning-material/session-2/slides';
import { presentation as session3 } from '@learning-material/session-3/slides';
import { presentation as session5 } from '@learning-material/session-5/slides';
import { presentation as backtestParameters } from '@learning-material/backtest-parameters/slides';
import { BACKTEST_QUESTIONS, WHEN_QUESTION } from './questions';

// A live call before the self-paced Session 5: a recap, the backtest parameters people choose in Task 2, how the
// session works, what we want feedback on, and then
// people start the workbook while we stay on the call to help.

const TITLE = N_('Introduction to Session 5');
const LABEL = N_('Session 5 · Introduction');
const PARTS = [N_('Recap'), N_('Backtest parameters'), N_('How Session 5 works'), N_('Your feedback')];

/** The workbook, by its short link, so it is easy to read off the screen and type. */
const WORKBOOK = 'https://chap-sandbox.dhis2.org/learning-material/session-5/';
const WORKBOOK_TEXT = 'chap-sandbox.dhis2.org/learning-material/session-5';

const SESSIONS = [
    N_('<strong>Session 1.</strong> Models, baseline models and metrics.'),
    N_('<strong>Session 2.</strong> Evaluating models, and comparing them with a baseline model.'),
    N_('<strong>Session 3.</strong> How much to trust an evaluation: selection bias.'),
    N_('<strong>Session 4.</strong> Getting climate data for modeling with Open Geo Service.'),
];

/** The three steps of the decision support setup. Each is one task in the workbook. */
const STEPS: [string, string][] = [
    [N_('Task 1: the data'), N_('Start your setup and bring in weekly dengue cases and climate data from DHIS2.')],
    [N_('Task 2: two models'), N_('Evaluate two models and compare them with a simple baseline model.')],
    [N_('Task 3: the decision'), N_('Decide whether one is good enough to use. If so, create a prediction setup with it.')],
];

const SELF_PACED = [
    N_('You do the tasks yourself, in the Modeling App, when it suits you.'),
    N_('The tasks say what to find out, not which buttons to press. We want to see whether the Modeling App leads you there.'),
];

const FEEDBACK = [
    N_('Where you got stuck, and what was unclear.'),
    N_('What you would change, and what you wish the Modeling App did.'),
    N_('Answer the short form after each task, even if you stopped partway. We see what you did under your label, not your name.'),
];

/** The open channel on the DHIS2 Slack where people ask for help with the webinar series. */
const HELP_CHANNEL = '#climate-webinar-series';

const STUCK = [
    N_('<strong>Hints.</strong> Each task has a hint you can open.'),
    N_('<strong>Example dengue staffing.</strong> If a task does not work, a button opens the trainer’s finished setup. Read it, do not change it, and go on with the next task.'),
    N_('<strong>Ask us.</strong> Here on the call now, or later in {{channel}} on the DHIS2 Slack. The channel is open, so anyone can join it.'),
];

const pointsSlide = (title: string, part: number, items: string[], lede?: string, kicker?: string): Slide => ({
    title,
    part,
    steps: items.length - 1,
    content: ({ step }) => (
        <>
            <Heading kicker={kicker && i18n.t(kicker)} title={i18n.t(title)} lede={lede && i18n.t(lede)} />
            <Points step={step} items={items.map(item => rich(i18n.t(item, { channel: HELP_CHANNEL })))} />
        </>
    ),
});

/** The three steps side by side, shown one at a time. */
const Steps = ({ step }: { step: number }) => {
    const exporting = useExporting();
    return (
        <div className="flow intro-steps">
            {STEPS.map(([name, text], index) => {
                const hidden = !exporting && index > step ? ' reveal-hidden' : '';
                return [
                    index > 0 && <span key={`arrow-${name}`} className={'flow-arrow' + hidden} aria-hidden>→</span>,
                    <div key={name} className={'flow-step' + hidden} aria-hidden={hidden ? true : undefined}>
                        <p><strong>{i18n.t(name)}</strong></p>
                        <p>{i18n.t(text)}</p>
                    </div>,
                ];
            })}
        </div>
    );
};

export const presentation: Presentation = {
    slug: 'session-5-intro',
    label: LABEL,
    title: TITLE,
    parts: PARTS,
    live: [...BACKTEST_QUESTIONS, WHEN_QUESTION],
    slides: [
        {
            title: TITLE,
            kind: 'title',
            content: () => (
                <TitleSlide eyebrow={i18n.t('Chap webinar · Session 5')} title={i18n.t('Practice on model evaluation')}
                    lede={i18n.t('Practicing the material on evaluation from the first three sessions.')}
                    parts={PARTS.map(part => i18n.t(part))} />
            ),
        },
        {
            title: N_('Questions on your phone'),
            content: () => (
                <div className="live-join-slide">
                    <div>
                        <Heading kicker={i18n.t('Before we start')} title={i18n.t('Questions on your phone')}
                            lede={i18n.t('Scan the code and keep the page open. We ask a few short questions during the call.')} />
                        <Note>{i18n.t('Anonymous: no name is saved. On a laptop, open the link we paste in the chat.')}</Note>
                        <LiveJoinedCount />
                    </div>
                    <LiveJoin />
                </div>
            ),
        },
        pointsSlide(N_('The webinars so far'), 0, SESSIONS, N_('Session 5 puts these ideas to use in the Modeling App.')),

        // Recap ------------------------------------------------------------------------------------------------------
        {
            title: N_('Part 1: Recap'),
            kind: 'section',
            part: 0,
            content: () => <SectionSlide part={0} of={PARTS.length} title={i18n.t('Recap')}
                question={i18n.t('Four ideas the tasks build on.')} />,
        },
        ...takeSlides(session2, ['The model terms in one picture'], 0),
        ...takeSlides(session1, ['Four baseline models'], 0),
        ...takeSlides(backtestParameters, ['What a backtest does'], 0),
        ...takeSlides(session3, ['What we mean by selection bias'], 0),

        // Backtest parameters ----------------------------------------------------------------------------------------
        {
            title: N_('Part 2: Backtest parameters'),
            kind: 'section',
            part: 1,
            content: () => <SectionSlide part={1} of={PARTS.length} title={i18n.t('Backtest parameters')}
                question={i18n.t('The settings you choose in Task 2 to test the models on past data. The pictures use months: read each month as a week.')} />,
        },
        ...takeSlides(backtestParameters, ['Forecast periods', 'Number of splits', 'Step between splits', 'Number of training runs', 'Try the backtest parameters'], 1),
        ...BACKTEST_QUESTIONS.map((question, index): Slide => ({
            title: `Backtest parameters: question ${index + 1}`,
            part: 1,
            live: [question],
            content: () => (
                <>
                    <Heading kicker={i18n.t('Backtest parameters')} title={i18n.t('Question {{number}} of {{total}}', { number: index + 1, total: BACKTEST_QUESTIONS.length })} />
                    <LivePoll question={question} />
                </>
            ),
        })),

        // How Session 5 works ----------------------------------------------------------------------------------------
        {
            title: N_('Part 3: How Session 5 works'),
            kind: 'section',
            part: 2,
            content: () => <SectionSlide part={2} of={PARTS.length} title={i18n.t('How Session 5 works')}
                question={i18n.t('A session you do on your own, in the Modeling App.')} />,
        },
        pointsSlide(N_('A self-paced session'), 2, SELF_PACED),
        {
            title: N_('The decision support setup'),
            part: 2,
            steps: STEPS.length - 1,
            content: ({ step }) => (
                <>
                    <Heading title={i18n.t('The decision support setup')}
                        lede={i18n.t('A new, experimental way through the Modeling App 7.7, from DHIS2 data to a prediction setup. You go through it in three tasks.')} />
                    <Steps step={step} />
                </>
            ),
        },
        ...takeSlides(session5, ['How this session works'], 2),
        pointsSlide(N_('Signing in, and your label'), 2, [
            N_('Everyone signs in to the same training DHIS2, with one shared login.'),
            N_('The workbook gives you a label, such as <strong>Pepper9168</strong>. It names your decision support setup and keeps your work apart from everyone else’s.'),
            N_('Use the same browser all the way through. Started in another browser? The workbook can bring your label back.'),
        ]),

        // Your feedback ----------------------------------------------------------------------------------------------
        {
            title: N_('Part 4: Your feedback'),
            kind: 'section',
            part: 3,
            content: () => <SectionSlide part={3} of={PARTS.length} title={i18n.t('Your feedback')}
                question={i18n.t('What we want to hear from you, and where to get help.')} />,
        },
        pointsSlide(N_('What we want your feedback on'), 3, FEEDBACK,
            N_('The decision support setup comes from internal discussions. It is new and may change, and we want to develop it together with you. In Session 6, on 17 December, we go through what you told us.')),
        pointsSlide(N_('If you get stuck'), 3, STUCK, N_('Telling us where you got stuck is useful feedback too.')),
        {
            title: N_('When will you do the tasks?'),
            part: 3,
            live: [WHEN_QUESTION],
            content: () => (
                <>
                    <Heading title={i18n.t('Your plan')} />
                    <LivePoll question={WHEN_QUESTION} />
                </>
            ),
        },
        {
            title: N_('Start now'),
            part: 3,
            content: () => (
                <>
                    <Heading title={i18n.t('Start now')}
                        lede={i18n.t('Open the workbook on your computer, in its own tab. We stay on the call: ask here if you get stuck.')} />
                    <p className="workbook-link"><a href={WORKBOOK} target="_blank" rel="noreferrer">{WORKBOOK_TEXT}</a></p>
                    <Note>{i18n.t('Open until 15 December. About 45 minutes, plus waiting while Chap runs your evaluation. You can skip the workbook’s recap and backtest parameters: we just did them.')}</Note>
                </>
            ),
        },
    ],
};
