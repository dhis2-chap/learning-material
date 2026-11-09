import { useState } from 'react';

export interface QuizOption {
    label: string;
    correct?: boolean;
    /** Shown once the option is picked. */
    explanation: string;
}

/** A quick question for the room: each pick explains itself, and a wrong pick does not give the answer away. */
export const Quiz = ({ question, options }: { question: string; options: QuizOption[] }) => {
    const [picked, setPicked] = useState<number | null>(null);
    const answer = picked === null ? null : options[picked];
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
                            onClick={() => setPicked(index)}
                        >
                            <span className="quiz-letter">{String.fromCharCode(65 + index)}</span>
                            {option.label}
                        </button>
                    );
                })}
            </div>
            <p className={`quiz-feedback ${answer ? (answer.correct ? 'right' : 'wrong') : ''}`} aria-live="polite">
                {answer ? `${answer.correct ? 'Yes.' : 'Not quite. Try another.'} ${answer.explanation}` : 'Discuss in pairs, then pick an answer.'}
            </p>
        </div>
    );
};
