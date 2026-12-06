import { Heading, i18n, N_, Note, type Slide } from '@learning-material/deck';
import { SYNTHETIC_DISTRICT_LONG } from '@learning-material/data';
import { CapacityGridView } from '@learning-material/teaching';

const TITLE = N_('Training, validation and test');

/**
 * The overfitting demo again, with two settings and the last two years held out: the settings are picked on one
 * (validation) and checked on the other (test), where other settings can do better. A longer made-up district than
 * Session 1's, so there are six years to train on.
 */
export const trainValidationTest: Slide = {
    title: TITLE,
    part: 2,
    content: () => (
        <>
            <Heading
                title={i18n.t(TITLE)}
                lede={i18n.t('The model learns a seasonal shape from 2018–2023, with two settings: how many past months it uses, and a penalty that holds it back from leaning on any one of them. Both years agree on which settings are good. But on 2024 the best was a lucky one outside that region, and on 2025 it is among the worst.')}
            />
            <CapacityGridView data={SYNTHETIC_DISTRICT_LONG} />
            <Note>{i18n.t('The model from the Overfitting slide with a seasonal shape added, a small one made for teaching, not one of Chap’s, on the made-up {{district}}.', { district: i18n.t(SYNTHETIC_DISTRICT_LONG.name) })}</Note>
        </>
    ),
};
