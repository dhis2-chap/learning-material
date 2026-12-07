import { useState } from 'react';
import { useExporting, usePresentationSlug } from './context';
import { i18n } from './i18n';
import { isLiveCode, participantId, sendTaskAnswer, useSessionCode } from './responses';
import './task-feedback.css';

interface Prompt {
    id: string;
    question: string;
    help?: string;
    options?: { label: string }[];
}

interface Props {
    choices: (Prompt & { options: { label: string }[] })[];
    comment: Prompt;
}

type Answers = Record<string, string | number>;

/** One receipt per question, including when only some of the answers reached the service. */
const receipts = new Map<string, string | number>();
const receipt = (key: string) => {
    try {
        const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null') ?? receipts.get(key);
        return typeof value === 'number' || typeof value === 'string' ? value : undefined;
    } catch {
        return receipts.get(key);
    }
};

/** Picks not sent yet, kept for this tab so they survive moving to another slide and back. */
const readDraft = (key: string): Answers => {
    try {
        const value: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? 'null');
        return value && typeof value === 'object' ? value as Answers : {};
    } catch {
        return {};
    }
};
const keepDraft = (key: string, answers: Answers) => {
    try {
        window.sessionStorage.setItem(key, JSON.stringify(answers));
    } catch {
        // The picks stay while the slide is open.
    }
};

/** A participant can send any of the questions on this form. Their first submitted response to each is final. */
export const TaskFeedback = (props: Props) => {
    const presentation = usePresentationSlug();
    const exporting = useExporting();
    const [code] = useSessionCode();
    // A previous live room in browser storage should never make a task comment readable at /live.
    const session = isLiveCode(code) ? '' : code;
    const key = !exporting && presentation ? `chap-learning:task:${presentation}:${session}:${participantId()}` : '';
    return <FeedbackForm key={`${key}:${props.comment.id}`} {...props} presentation={presentation ?? ''} session={session} receiptPrefix={key} />;
};

const FeedbackForm = ({ choices, comment, presentation, session, receiptPrefix }: Props & {
    presentation: string;
    session: string;
    receiptPrefix: string;
}) => {
    const [saved, setSaved] = useState<Answers>(() => {
        const answers: Answers = {};
        if (receiptPrefix) {
            for (const question of [...choices, comment]) {
                const value = receipt(`${receiptPrefix}:${question.id}`);
                if (value != null) answers[question.id] = value;
            }
        }
        return answers;
    });
    const draftKey = receiptPrefix && `${receiptPrefix}:draft:${comment.id}`;
    const [draft, setDraft] = useState<Answers>(() => {
        const kept = draftKey ? readDraft(draftKey) : {};
        // Only picks that still fit the form: an option index it has, or text for the comment.
        const fits = (question: Prompt) => question.options
            ? Number.isInteger(kept[question.id]) && (kept[question.id] as number) < question.options.length
            : typeof kept[question.id] === 'string';
        const usable = Object.fromEntries([...choices, comment].filter(fits).map(({ id }) => [id, kept[id]]));
        return { ...usable, ...saved };
    });
    const [status, setStatus] = useState<'idle' | 'sending' | 'failed' | 'conflict'>('idle');
    const pending = [...choices, comment].filter(({ id }) => draft[id] != null && String(draft[id]).trim() && saved[id] == null);
    const update = (id: string, value: string | number) => {
        setDraft(previous => {
            const next = { ...previous, [id]: value };
            if (draftKey) keepDraft(draftKey, next);
            return next;
        });
        setStatus('idle');
    };
    const sending = status === 'sending';
    const submit = async () => {
        if (!receiptPrefix || !pending.length || sending) return;
        setStatus('sending');
        const results = await Promise.all(pending.map(async question => {
            const value = draft[question.id];
            const answer = typeof value === 'number' && question.options
                ? { choice: value, label: question.options[value].label }
                : { text: String(value).trim() };
            const result = await sendTaskAnswer({ presentation, session, question: question.id, attempt: 1, ...answer });
            if (result === 'failed') return result;
            const key = `${receiptPrefix}:${question.id}`;
            // Another tab may already have sent an answer. Show its receipt if available.
            // An empty string means it arrived but the service keeps the original value private.
            const accepted = result === 'conflict' ? (receipt(key) ?? '') : (answer.text ?? value);
            receipts.set(key, accepted);
            if (result === 'saved') {
                try {
                    window.localStorage.setItem(key, JSON.stringify(accepted));
                } catch {
                    // The receipt stays in memory for this page.
                }
            }
            setSaved(previous => ({ ...previous, [question.id]: accepted }));
            setDraft(previous => ({ ...previous, [question.id]: accepted }));
            return result;
        }));
        setStatus(results.includes('failed') ? 'failed' : results.includes('conflict') ? 'conflict' : 'idle');
    };
    const disabled = (id: string) => !receiptPrefix || sending || saved[id] != null;

    return (
        <form className="open-question task-feedback" onSubmit={event => { event.preventDefault(); void submit(); }}>
            {choices.map(question => (
                <fieldset key={question.id} className="field" disabled={disabled(question.id)}>
                    <legend className="field-label">{i18n.t(question.question)}</legend>
                    {question.help && <span className="field-help">{i18n.t(question.help)}</span>}
                    <div className="task-options">
                        {question.options.map((option, index) => (
                            <label key={index} className="check">
                                <input type="radio" name={question.id} checked={draft[question.id] === index}
                                    onChange={() => update(question.id, index)} />
                                {i18n.t(option.label)}
                            </label>
                        ))}
                    </div>
                </fieldset>
            ))}
            <label className="field">
                <span className="field-label">{i18n.t(comment.question)}</span>
                {comment.help && <span className="field-help">{i18n.t(comment.help)}</span>}
                <textarea rows={2} maxLength={2000} disabled={disabled(comment.id)}
                    value={draft[comment.id] ?? ''} onChange={event => update(comment.id, event.target.value)} />
            </label>
            {receiptPrefix && (
                <div className="task-submit">
                    <button className="button button-primary" type="submit" disabled={sending || !pending.length}>
                        {i18n.t('Send feedback')}
                    </button>
                    <span aria-live="polite">
                        {sending ? i18n.t('Sending…')
                            : status === 'failed' ? i18n.t('Some feedback could not be sent. Try again to send the remaining answers.')
                            : status === 'conflict' || Object.values(saved).includes('') ? i18n.t('An answer was already sent from this browser. The first answer counts.')
                            : !pending.length && Object.keys(saved).length > 0 ? i18n.t('Sent. Thank you.') : ''}
                    </span>
                </div>
            )}
        </form>
    );
};
