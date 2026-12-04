import { useState } from 'react';
import { usePresentationSlug, useExporting } from './context';
import { recordPick, useMyAnswers } from './responses';

export interface QuizOption {
    label: string;
    correct?: boolean;
    /** Shown once the option is picked. */
    explanation: string;
}

/** A question written once and used on a slide and on the results page. `id` is stable: answers are saved under it. */
export interface QuizQuestion {
    id: string;
    question: string;
    options: QuizOption[];
}

const ROOM_PROMPT = 'Discuss in pairs, then pick an answer.';
const SAVED_PROMPT = 'Pick the answer you think is right. If it is wrong, you can try again.';

/**
 * A quick question: each pick explains itself, and a wrong pick does not give the answer away.
 * With an `id`, every pick is saved anonymously (see `responses.ts`) and the last one is shown again on return.
 */
export const Quiz = ({ id, question, options, prompt }: { id?: string; question: string; options: QuizOption[]; prompt?: string }) => {
    const presentation = usePresentationSlug();
    const saving = Boolean(id && presentation);
    // An export shows the question as it is first seen, not what this browser picked.
    const exporting = useExporting();
    const mine = useMyAnswers(presentation ?? '');
    const saved = exporting ? undefined : mine[id ?? '']?.picks;
    const [local, setLocal] = useState<number | null>(null);
    const picked = saving ? (saved?.at(-1)?.choice ?? null) : local;
    const answer = picked === null ? null : options[picked];

    const pick = (index: number) => {
        if (saving) {
            if (index === picked) return;
            recordPick(presentation!, id!, { choice: index, label: options[index].label, correct: Boolean(options[index].correct) });
        } else setLocal(index);
    };

    return (
        <div className="quiz">
            <p className="quiz-question">{question}</p>
            <div className="quiz-options">
                {options.map((option, index) => {
                    const state = picked === index ? (option.correct ? 'right' : 'wrong') : '';
                    return (
                        <button
                            key={option.label}
                            type="button"
                            className={`quiz-option ${state}`}
                            aria-pressed={picked === index}
                            onClick={() => pick(index)}
                        >
                            <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                            {option.label}
                        </button>
                    );
                })}
            </div>
            <p className={`quiz-feedback ${answer ? (answer.correct ? 'right' : 'wrong') : ''}`} aria-live="polite">
                {answer
                    ? `${answer.correct ? 'Yes.' : 'Not quite. Try another.'} ${answer.explanation}`
                    : (prompt ?? (saving ? SAVED_PROMPT : ROOM_PROMPT))}
            </p>
        </div>
    );
};
