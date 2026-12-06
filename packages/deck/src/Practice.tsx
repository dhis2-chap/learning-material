import { useState } from 'react';
import { useExporting, usePresentationSlug } from './context';
import { i18n } from './i18n';
import type { QuizQuestion } from './Quiz';
import { cleanSessionCode, recordText, startOver, useMyAnswers, useSessionCode, type MyAnswers } from './responses';
import { rich } from './rich';

/** Text marked with N_ where it was written, translated here; nothing when there is none. */
const translated = (text?: string) => (text ? i18n.t(text) : text);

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
                <span className="field-label">{i18n.t('Session code (if your trainer gave you one)')}</span>
                <span className="session-code-row">
                    <input type="text" value={draft} onChange={event => setDraft(event.target.value)} placeholder={i18n.t('e.g. MW-2026-11')} maxLength={32} />
                    <button type="submit" className="button" disabled={cleanSessionCode(draft) === code}>{i18n.t('Save')}</button>
                </span>
                <span className="field-help">{code ? i18n.t('Your answers are saved under {{code}}.', { code }) : i18n.t('No code: your answers are still saved, without a session.')}</span>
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
                <span className="quiz-question">{i18n.t(question)}</span>
                {help && <span className="field-help">{i18n.t(help)}</span>}
                <textarea value={text} onChange={event => setText(event.target.value)} rows={5} maxLength={2000} />
            </label>
            <button type="submit" className="button button-primary" disabled={!text.trim() || !changed}>
                {saved && !changed ? i18n.t('Sent. Thank you.') : saved ? i18n.t('Send the new answer') : i18n.t('Send')}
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
                    ? i18n.t('You have not answered any questions yet.')
                    : answered.length < questions.length
                      ? i18n.t('Right on the first try: {{right}} of {{answered}} ({{missing}} not answered).', { right: firstRight, answered: answered.length, missing: questions.length - answered.length })
                      : i18n.t('Right on the first try: {{right}} of {{answered}}.', { right: firstRight, answered: answered.length })}
            </p>
            <ol className="summary-list">
                {questions.map(question => {
                    const picks = answers[question.id]?.picks ?? [];
                    const right = question.options.find(option => option.correct);
                    const state = picks.length === 0 ? 'skipped' : picks[0].correct ? 'right' : 'wrong';
                    return (
                        <li key={question.id} className={`summary-item summary-${state}`}>
                            <p className="summary-question">{i18n.t(question.question)}</p>
                            <p>
                                <strong>{state === 'right' ? i18n.t('Right first time.') : state === 'wrong' ? i18n.t('First pick: {{label}}.', { label: translated(question.options[picks[0].choice]?.label) }) : i18n.t('Not answered.')}</strong>{' '}
                                {rich(i18n.t('The answer is <strong>{{answer}}</strong>.', { answer: translated(right?.label) }))} {translated(right?.explanation)}
                            </p>
                        </li>
                    );
                })}
            </ol>
            <button
                type="button"
                className="button"
                onClick={() => {
                    if (window.confirm(i18n.t('Clear your answers on this device, so someone else can start fresh? Answers already sent stay saved.'))) startOver(presentation);
                }}
            >
                {i18n.t('Start over on this device')}
            </button>
        </div>
    );
};
