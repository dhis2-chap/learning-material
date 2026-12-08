import { Heading, i18n, N_, type Presentation } from '@learning-material/deck';
import { SurveyForm } from './SurveyForm';

// One page: the form. The team reads the answers on for-trainers/quiz-results (SurveyAnswers), with the results key.
// The screenshots in src/screenshots/ were taken on a local DHIS2 2.42.7 with Modeling App 7.7.0 and chap-core 2.9.

const TITLE = N_('Survey of DHIS2 and Chap setups');

export const presentation: Presentation = {
    slug: 'setup-survey',
    label: N_('Survey'),
    title: TITLE,
    parts: [],
    feedback: false,
    slides: [
        {
            title: TITLE,
            scroll: true,
            content: () => (
                <>
                    <Heading
                        kicker={i18n.t('Survey')}
                        title={i18n.t('Tell us about your DHIS2 and Chap setup')}
                        lede={i18n.t('It takes about 10 minutes. Leave out what you do not know. Your answers are kept in this browser until you send them.')}
                    />
                    <SurveyForm />
                </>
            ),
        },
    ],
};
