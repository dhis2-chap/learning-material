import { useState } from 'react';
import { useExporting, usePresentationSlug } from './context';
import type { QuizQuestion } from './Quiz';
import { cleanSessionCode, recordText, startOver, useMyAnswers, useSessionCode, type MyAnswers } from './responses';

/** The code a trainer gives the room (or puts in the link as `?session=`), so answers can be read per workshop. */
export const SessionCode = () => {
    const [code, setCode] = useSessionCode();
    const [draft, setDraft] = useState(code);
    return (
        <form
            className="session-code"
            onSubmit={event => {
                event.preventDefault();
                setCode(draft);
                setDraft(cleanSessionCode(draft));
            }}
        >
            <label className="field">
                <span className="field-label">Session code (if your trainer gave you one)</span>
                <span className="session-code-row">
                    <input type="text" value={draft} onChange={event => setDraft(event.target.value)} placeholder="e.g. MW-2026-11" maxLength={32} />
                    <button type="submit" className="button" disabled={cleanSessionCode(draft) === code}>Save</button>
                </span>
                <span className="field-help">{code ? `Your answers are saved under ${code}.` : 'No code: your answers are still saved, without a session.'}</span>
            </label>
        </form>
    );
};

/** A free-text question. Sent when the participant presses the button; they can send a better answer later. */
export const OpenQuestion = ({ id, question, help }: { id: string; question: string; help?: string }) => {
    const presentation = usePresentationSlug();
    // An export shows the question empty, not what this browser sent.
    const exporting = useExporting();
    const mine = useMyAnswers(presentation ?? '');
    const saved = exporting ? '' : (mine[id]?.text ?? '');
    const [text, setText] = useState(saved);
    const changed = text.trim() !== saved.trim();
    return (
        <form
            className="open-question"
            onSubmit={event => {
                event.preventDefault();
                if (presentation && text.trim()) recordText(presentation, id, text.trim());
            }}
        >
            <label className="field">
                <span className="quiz-question">{question}</span>
                {help && <span className="field-help">{help}</span>}
                <textarea value={text} onChange={event => setText(event.target.value)} rows={5} maxLength={2000} />
            </label>
            <button type="submit" className="button button-primary" disabled={!text.trim() || !changed}>
                {saved && !changed ? 'Sent. Thank you.' : saved ? 'Send the new answer' : 'Send'}
            </button>
        </form>
    );
};

/** Each question with how this person did on their first try, and the explanation of the right answer. */
export const MyAnswersSummary = ({ questions }: { questions: QuizQuestion[] }) => {
    const presentation = usePresentationSlug() ?? '';
    const exporting = useExporting();
    const mine = useMyAnswers(presentation);
    const answers: MyAnswers = exporting ? {} : mine;
    const answered = questions.filter(question => answers[question.id]?.picks.length);
    const firstRight = answered.filter(question => answers[question.id].picks[0].correct).length;
    return (
        <div className="stack">
            <p className="summary-score">
                {answered.length === 0
                    ? 'You have not answered any questions yet.'
                    : `Right on the first try: ${firstRight} of ${answered.length}${answered.length < questions.length ? ` (${questions.length - answered.length} not answered)` : ''}.`}
            </p>
            <ol className="summary-list">
                {questions.map(question => {
                    const picks = answers[question.id]?.picks ?? [];
                    const right = question.options.find(option => option.correct);
                    const state = picks.length === 0 ? 'skipped' : picks[0].correct ? 'right' : 'wrong';
                    return (
                        <li key={question.id} className={`summary-item summary-${state}`}>
                            <p className="summary-question">{question.question}</p>
                            <p>
                                <strong>{state === 'right' ? 'Right first time.' : state === 'wrong' ? `First pick: ${question.options[picks[0].choice]?.label}.` : 'Not answered.'}</strong>{' '}
                                The answer is <strong>{right?.label}</strong>. {right?.explanation}
                            </p>
                        </li>
                    );
                })}
            </ol>
            <button
                type="button"
                className="button"
                onClick={() => {
                    if (window.confirm('Clear your answers on this device, so someone else can start fresh? Answers already sent stay saved.')) startOver(presentation);
                }}
            >
                Start over on this device
            </button>
        </div>
    );
};
