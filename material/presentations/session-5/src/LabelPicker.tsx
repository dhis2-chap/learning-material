import { useState } from 'react';
import { i18n, rich, useExporting } from '@learning-material/deck';
import { decisionName } from './appLink';
import { cleanLabel, isLabel, usePracticeLabel } from './label';
import './progress.css';

/** The participant's label, made by this browser, and how it ties their work in the Modeling App to this workbook. */
export const LabelPicker = () => {
    const exporting = useExporting();
    const [label, setLabel] = usePracticeLabel();
    const [draft, setDraft] = useState('');
    const shown = exporting ? 'Heron4271' : label;
    const own = cleanLabel(draft);
    return (
        <div className="label-picker">
            <p className="label-current"><span className="label-value">{shown}</span></p>
            <ol className="label-steps">
                <li>{rich(i18n.t('The Task 1 button opens the Modeling App with “Decision to support” filled in as <name/>. Keep it as it is.'), { name: <strong>{decisionName(shown)}</strong> })}</li>
                <li>{i18n.t('Your evaluations and your prediction setup belong to that setup, so they are found through it. You never type the label.')}</li>
                <li>{i18n.t('After each task, this workbook asks the training Chap what it has under your label and shows it here.')}</li>
            </ol>
            {!exporting && (
                <details className="label-restore">
                    <summary>{i18n.t('Started in another browser?')}</summary>
                    <form className="progress-label" onSubmit={event => {
                        event.preventDefault();
                        if (isLabel(own)) {
                            setLabel(own);
                            setDraft('');
                        }
                    }}>
                        <label className="field">
                            <span className="field-help">{i18n.t('This browser keeps your label. If you began the exercise in another browser, type the label you had there to find your work again.')}</span>
                            <span className="session-code-row">
                                <input type="text" value={draft} maxLength={24} placeholder={i18n.t('e.g. Heron4271')}
                                    onChange={event => setDraft(event.target.value)} />
                                <button type="submit" className="button" disabled={!isLabel(own)}>{i18n.t('Use this label')}</button>
                            </span>
                        </label>
                    </form>
                </details>
            )}
        </div>
    );
};

/** The decision name the Task 1 button fills in, with the participant's label in it. */
export const DecisionName = () => {
    const [label] = usePracticeLabel();
    const exporting = useExporting();
    return <strong>{decisionName(exporting ? 'Heron4271' : label)}</strong>;
};
