import { useEffect, useState } from 'react';
import { i18n, useExporting } from '@learning-material/deck';
import { decisionName } from './appLink';
import { cleanLabel, isLabel, suggestLabel, usePracticeLabel } from './label';
import './progress.css';

/** The participant's label: one is suggested, and they can copy it or type one of their own. */
export const LabelPicker = () => {
    const exporting = useExporting();
    const [label, setLabel] = usePracticeLabel();
    const [draft, setDraft] = useState('');
    const [copied, setCopied] = useState(false);

    // The first visit gets a suggestion straight away, so there is always a label to copy.
    useEffect(() => {
        if (!exporting && !isLabel(label)) setLabel(suggestLabel());
    }, [exporting, label, setLabel]);

    if (exporting) {
        return <p className="label-picker muted">{i18n.t('Your label shows here, for example Heron42.')}</p>;
    }
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(label);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            // Copying is not allowed here: the label is on screen to type.
        }
    };
    const own = cleanLabel(draft);
    return (
        <div className="label-picker">
            <p className="label-current">
                <span className="label-value">{label}</span>
                <button type="button" className="button" onClick={() => void copy()}>{copied ? i18n.t('Copied') : i18n.t('Copy')}</button>
            </p>
            <form className="progress-label" onSubmit={event => {
                event.preventDefault();
                if (isLabel(own)) {
                    setLabel(own);
                    setDraft('');
                }
            }}>
                <label className="field">
                    <span className="field-label">{i18n.t('Or use a word of your own')}</span>
                    <span className="session-code-row">
                        <input type="text" value={draft} maxLength={24} placeholder={i18n.t('e.g. a nickname and a number')}
                            onChange={event => setDraft(event.target.value)} />
                        <button type="submit" className="button" disabled={!isLabel(own)}>{i18n.t('Use it')}</button>
                    </span>
                    <span className="field-help">{i18n.t('One word, letters and digits only. Others will see it in the training Modeling App, so avoid your full name.')}</span>
                </label>
            </form>
        </div>
    );
};

/** The decision name to type in Task 1, with the participant's label in it. */
export const DecisionName = () => {
    const [label] = usePracticeLabel();
    const exporting = useExporting();
    return <strong>{decisionName(!exporting && isLabel(label) ? label : 'Heron42')}</strong>;
};
