import { useSyncExternalStore } from 'react';

/**
 * Saving participants' answers to the answers service (server/quiz-api), served at /quiz-api on the same host.
 * Nothing personal is sent: a random participant id kept in this browser, a session code the trainer hands
 * out, the question and the pick. Saving never blocks the slide; on a host without the service it does nothing.
 */
export const QUIZ_API = '/quiz-api';

const PARTICIPANT_KEY = 'chap-learning:participant';
const SESSION_KEY = 'chap-learning:session';
const answersKey = (presentation: string) => `chap-learning:answers:${presentation}`;

const storage = () => {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
};
const read = (key: string) => {
    try {
        return storage()?.getItem(key) ?? null;
    } catch {
        return null;
    }
};
const write = (key: string, value: string) => {
    try {
        storage()?.setItem(key, value);
    } catch {
        // Private windows may refuse storage; answers are still sent.
    }
};

/** Letters, digits and hyphens, upper case; what the service accepts. */
export const cleanSessionCode = (value: string) =>
    value.toUpperCase().replace(/[^A-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);

let memoryParticipant: string | null = null;
export const participantId = () => {
    const stored = read(PARTICIPANT_KEY) ?? memoryParticipant;
    if (stored) return stored;
    const id = `p-${crypto.randomUUID()}`;
    memoryParticipant = id;
    write(PARTICIPANT_KEY, id);
    return id;
};

const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/** A `?session=` in the link wins, so a trainer can share one link per workshop. */
const sessionFromUrl = () => {
    try {
        return cleanSessionCode(new URLSearchParams(window.location.search).get('session') ?? '');
    } catch {
        return '';
    }
};
let currentSession = sessionFromUrl() || read(SESSION_KEY) || '';
if (currentSession) write(SESSION_KEY, currentSession);

export const getSessionCode = () => currentSession;
export const setSessionCode = (value: string) => {
    currentSession = cleanSessionCode(value);
    write(SESSION_KEY, currentSession);
    notify();
};
export const useSessionCode = () => [useSyncExternalStore(subscribe, getSessionCode), setSessionCode] as const;

/** What this browser answered, per question: every pick in order, or the text. Shown on a "your answers" slide. */
export interface MyAnswer {
    picks: { choice: number; correct: boolean }[];
    text?: string;
}
export type MyAnswers = Record<string, MyAnswer>;

const cache = new Map<string, MyAnswers>();
export const getMyAnswers = (presentation: string): MyAnswers => {
    if (!cache.has(presentation)) {
        let parsed: MyAnswers = {};
        try {
            parsed = JSON.parse(read(answersKey(presentation)) ?? '{}') as MyAnswers;
        } catch {
            parsed = {};
        }
        cache.set(presentation, parsed);
    }
    return cache.get(presentation)!;
};
const saveMyAnswers = (presentation: string, answers: MyAnswers) => {
    cache.set(presentation, answers);
    write(answersKey(presentation), JSON.stringify(answers));
    notify();
};
export const useMyAnswers = (presentation: string) => useSyncExternalStore(subscribe, () => getMyAnswers(presentation));

/** Forget this browser's answers, e.g. to hand the device to the next person. A new participant id too. */
export const startOver = (presentation: string) => {
    memoryParticipant = null;
    try {
        storage()?.removeItem(PARTICIPANT_KEY);
    } catch {
        // ignore
    }
    saveMyAnswers(presentation, {});
};

const send = (body: Record<string, unknown>) => {
    try {
        void fetch(`${QUIZ_API}/answers`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...body, session: getSessionCode(), participant: participantId() }),
            keepalive: true,
        }).catch(() => undefined);
    } catch {
        // Saving is best effort; the participant carries on either way.
    }
};

/** Save one pick. Every pick is saved, so the team sees which wrong answers people try before the right one. */
export const recordPick = (presentation: string, question: string, pick: { choice: number; label: string; correct: boolean }) => {
    const answers = getMyAnswers(presentation);
    const previous = answers[question]?.picks ?? [];
    saveMyAnswers(presentation, { ...answers, [question]: { ...answers[question], picks: [...previous, { choice: pick.choice, correct: pick.correct }] } });
    send({ presentation, question, attempt: previous.length + 1, ...pick });
};

export const recordText = (presentation: string, question: string, text: string) => {
    const answers = getMyAnswers(presentation);
    const previous = answers[question];
    saveMyAnswers(presentation, { ...answers, [question]: { picks: previous?.picks ?? [], text } });
    send({ presentation, question, attempt: (previous?.text ? 2 : 1), text });
};
