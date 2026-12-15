import { useState } from 'react';
import { usePresentationSlug, useExporting } from './context';
import { answersFromUrl } from './exporting';
import { i18n, N_ } from './i18n';
import { recordPick, useMyAnswers } from './responses';

export interface QuizOption {
    label: string;
    correct?: boolean;
    /** Neither right nor wrong when picked, and only its explanation is shown: "I don't know", or an answer to a question with no right answer. */
    unsure?: boolean;
    /** Shown once the option is picked. */
    explanation: string;
}

/** A question written once and used on a slide and on the results page. `id` is stable: answers are saved under it. */
export interface QuizQuestion {
    id: string;
    question: string;
    options: QuizOption[];
}

const ROOM_PROMPT = N_('Discuss in pairs, then pick an answer.');
const SAVED_PROMPT = N_('Pick the answer you think is right. If it is wrong, you can try again.');

/**
 * A quick question: each pick explains itself, and a wrong pick does not give the answer away.
 * With an `id`, every pick is saved anonymously (see `responses.ts`) and the last one is shown again on return.
 */
export const Quiz = ({ id, question, options, prompt }: { id?: string; question: string; options: QuizOption[]; prompt?: string }) => {
    const presentation = usePresentationSlug();
    const saving = Boolean(id && presentation);
    // An export shows the question as it is first seen, not what this browser picked; an export with the answers
    // (`&answers`) shows the right one picked, with its explanation.
    const exporting = useExporting();
    const key = exporting && answersFromUrl() ? options.findIndex(option => option.correct) : -1;
    const mine = useMyAnswers(presentation ?? '');
    const saved = exporting ? undefined : mine[id ?? '']?.picks;
    const [local, setLocal] = useState<number | null>(null);
    const picked = key >= 0 ? key : saving ? (saved?.at(-1)?.choice ?? null) : local;
    const answer = picked === null ? null : options[picked];

    const pick = (index: number) => {
        if (saving) {
            if (index === picked) return;
            recordPick(presentation!, id!, { choice: index, label: options[index].label, correct: Boolean(options[index].correct) });
        } else setLocal(index);
    };

    return (
        <div className="quiz">
            <p className="quiz-question">{i18n.t(question)}</p>
            <div className="quiz-options">
                {options.map((option, index) => {
                    const state = picked === index ? (option.unsure ? 'unsure' : option.correct ? 'right' : 'wrong') : '';
                    return (
                        <button
                            key={option.label}
                            type="button"
                            className={`quiz-option ${state}`}
                            aria-pressed={picked === index}
                            onClick={() => pick(index)}
                        >
                            <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                            {i18n.t(option.label)}
                        </button>
                    );
                })}
            </div>
            <p className={`quiz-feedback ${answer && !answer.unsure ? (answer.correct ? 'right' : 'wrong') : ''}`} aria-live="polite">
                {answer?.unsure
                    ? i18n.t(answer.explanation)
                    : answer
                    ? `${answer.correct ? i18n.t('Yes.') : i18n.t('Not quite. Try another.')} ${answer.explanation && i18n.t(answer.explanation)}`
                    : i18n.t(prompt ?? (saving ? SAVED_PROMPT : ROOM_PROMPT))}
            </p>
        </div>
    );
};
