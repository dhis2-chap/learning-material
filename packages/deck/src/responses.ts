import { useSyncExternalStore } from 'react';

/**
 * Saving participants' answers to the answers service (server/quiz-api), served at /quiz-api on the same host.
 * Nothing personal is sent: a random participant id kept in this browser, a session code the trainer hands
 * out, the question and the pick. Saving never blocks the slide; on a host without the service it does nothing.
 */
export const QUIZ_API = '/quiz-api';

/**
 * A phone that opens the live page sends one answer to this question id, so the join slide can count the people
 * connected with the same `/live` totals as any question. The results page only shows the questions it knows, so this
 * one never appears there.
 */
export const JOINED_QUESTION = 'joined';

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

/**
 * A random UUID. `crypto.randomUUID` exists only on https and localhost; phones on `pnpm dev --host` open the page
 * over plain http at the wifi address, where only `getRandomValues` is there.
 */
export const randomId = () => {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const hex = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

let memoryParticipant: string | null = null;
export const participantId = () => {
    const stored = read(PARTICIPANT_KEY) ?? memoryParticipant;
    if (stored) return stored;
    const id = `p-${randomId()}`;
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

// Slide feedback ------------------------------------------------------------------------------------------------

/** The question id a slide's thumbs and comments are saved under: `slide-` and its title as a slug, 64 characters at most. */
export const slideFeedbackId = (title: string) => {
    const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 58).replace(/-+$/, '');
    return `slide-${slug || 'untitled'}`;
};

/** 1 for thumb up (the slide was clear), 0 for thumb down. */
export type Thumb = 0 | 1;

const thumbsKey = (presentation: string) => `chap-learning:thumbs:${presentation}`;
const thumbs = new Map<string, Record<string, Thumb>>();
const getThumbs = (presentation: string) => {
    if (!thumbs.has(presentation)) {
        let parsed: Record<string, Thumb> = {};
        try {
            parsed = JSON.parse(read(thumbsKey(presentation)) ?? '{}') as Record<string, Thumb>;
        } catch {
            parsed = {};
        }
        thumbs.set(presentation, parsed);
    }
    return thumbs.get(presentation)!;
};
/** The thumb this browser gave each slide, by `slideFeedbackId`, so it still shows when the reader comes back. */
export const useThumbs = (presentation: string) => useSyncExternalStore(subscribe, () => getThumbs(presentation));

const sendFeedback = async (presentation: string, title: string, body: { choice: Thumb } | { text: string }) => {
    try {
        const response = await fetch(`${QUIZ_API}/answers`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                ...body, presentation, question: slideFeedbackId(title), label: title.slice(0, 300), attempt: 1,
                session: getSessionCode(), participant: participantId(),
            }),
        });
        return response.ok;
    } catch {
        return false;
    }
};

/** Save a thumb up or down on a slide. Best effort, like quiz picks. */
export const recordThumb = (presentation: string, title: string, thumb: Thumb) => {
    const next = { ...getThumbs(presentation), [slideFeedbackId(title)]: thumb };
    thumbs.set(presentation, next);
    write(thumbsKey(presentation), JSON.stringify(next));
    notify();
    void sendFeedback(presentation, title, { choice: thumb });
};

/** Send a comment or question on a slide. True when it arrived, so the reader is told when it did not. */
export const sendSlideComment = (presentation: string, title: string, text: string) => sendFeedback(presentation, title, { text });

// Live answers ---------------------------------------------------------------------------------------------------

/** Letters and digits that cannot be mixed up when read off a screen (no 0/O, 1/I/L). */
const LIVE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LIVE_CODE = /^LIVE-[A-Z0-9]{6,12}$/;

/** A fresh live session code, e.g. `LIVE-7KQ4M2`. Random, so people outside the room cannot guess it. */
export const newLiveCode = (random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))) =>
    `LIVE-${[...random(6)].map(byte => LIVE_ALPHABET[byte % LIVE_ALPHABET.length]).join('')}`;

export const isLiveCode = (value: string) => LIVE_CODE.test(value);

/** `?live=LIVE-…` in the link: this browser is a participant answering from their phone. */
export const liveCodeFromUrl = (search = window.location.search) => {
    const code = (new URLSearchParams(search).get('live') ?? '').toUpperCase();
    return isLiveCode(code) ? code : null;
};

/** `?live=LIVE-…&view=deck`: this browser goes through the slides on its own and answers on the question slides. */
export const selfPacedCodeFromUrl = (search = window.location.search) =>
    new URLSearchParams(search).get('view') === 'deck' ? liveCodeFromUrl(search) : null;

/**
 * The presenter's live room for a presentation: the code (public, in the QR code) and a key that stays in this browser
 * and lets only this presenter move the room to the next question. Kept so a reload keeps the same room.
 */
interface Room {
    code: string;
    key: string;
}
const presenterKey = (presentation: string) => `chap-learning:live:${presentation}`;
const newRoom = (): Room => ({
    code: newLiveCode(),
    key: [...crypto.getRandomValues(new Uint8Array(18))].map(byte => byte.toString(16).padStart(2, '0')).join(''),
});
const rooms = new Map<string, Room>();
const getRoom = (presentation: string): Room => {
    const cached = rooms.get(presentation);
    if (cached) return cached;
    let room: Room | null = null;
    try {
        const stored = JSON.parse(read(presenterKey(presentation)) ?? 'null') as Room | null;
        if (stored && isLiveCode(stored.code) && typeof stored.key === 'string' && stored.key.length >= 16) room = stored;
    } catch {
        room = null;
    }
    room ??= newRoom();
    write(presenterKey(presentation), JSON.stringify(room));
    rooms.set(presentation, room);
    return room;
};
export const getPresenterCode = (presentation: string) => getRoom(presentation).code;
/** Start a new room: answers from the previous one stay saved, but are no longer shown. */
export const resetPresenterCode = (presentation: string) => {
    const room = newRoom();
    rooms.set(presentation, room);
    write(presenterKey(presentation), JSON.stringify(room));
    notify();
};
export const usePresenterCode = (presentation: string) => useSyncExternalStore(subscribe, () => getPresenterCode(presentation));

/**
 * The link a participant opens (the QR code holds it): one link per room, the phone follows the presenter. `lang`
 * (`fr`) shows the phone page in the language of the slides.
 */
export const joinUrl = (code: string, location: { origin: string; pathname: string } = window.location, lang?: string) =>
    `${location.origin}${location.pathname}?live=${code}${lang && lang !== 'en' ? `&lang=${lang}` : ''}`;

/** Tell the phones in the room which question is on the screen now; null shows "waiting". Best effort. */
export const openLiveQuestion = (presentation: string, question: string | null) => {
    const { code, key } = getRoom(presentation);
    try {
        void fetch(`${QUIZ_API}/open`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ presentation, session: code, key, question }),
        }).catch(() => undefined);
    } catch {
        // The slide still works without the service.
    }
};

export interface LiveCurrent {
    /** The question on the presenter's screen, or null while they wait. */
    question: string | null;
    /** Every question shown so far in this room. */
    released: string[];
    /** The quiz questions whose answer the presenter has shown: they are closed, and count on the leaderboard. */
    revealed: string[];
}

/** What the presenter shows now. `undefined` when the service cannot be reached. */
export const fetchCurrentQuestion = async (presentation: string, session: string): Promise<LiveCurrent | undefined> => {
    try {
        const params = new URLSearchParams({ presentation, session });
        const response = await fetch(`${QUIZ_API}/current?${params}`, { cache: 'no-store' });
        if (!response.ok) return undefined;
        const body = (await response.json()) as Partial<LiveCurrent>;
        return { question: body.question ?? null, released: body.released ?? [], revealed: body.revealed ?? [] };
    } catch {
        return undefined;
    }
};

interface AnswerSubmission {
    presentation: string;
    session: string;
    question: string;
    attempt: number;
    choice?: number;
    label?: string;
    correct?: boolean;
    text?: string;
}

const postAnswer = async (path: 'answers' | 'answers/once', body: AnswerSubmission) => {
    try {
        const response = await fetch(`${QUIZ_API}/${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...body, attempt: Math.min(body.attempt, 50), participant: participantId() }),
        });
        const receipt = await response.json();
        if (response.status === 409 && receipt.error === 'already answered') return 'conflict';
        return response.ok && receipt.ok === true ? 'saved' : 'failed';
    } catch {
        return 'failed';
    }
};

/**
 * The id an option of a `multiple` live poll is saved under. Each option is a pick of its own, 1 when picked and 0
 * when not, so the service's "latest pick a person" still counts it right when someone changes their mind.
 */
export const liveOptionId = (question: string, index: number) => `${question}-${index + 1}`;

/**
 * What a phone sends for a `multiple` poll: the first time a pick for every option, so each option hears from
 * everyone who answered; after that only the options that changed since `previous`.
 */
export const optionPicks = (question: string, labels: string[], picked: number[], previous?: number[]) =>
    labels
        .map((label, index) => ({ question: liveOptionId(question, index), choice: picked.includes(index) ? 1 : 0, label }))
        .filter((_, index) => !previous || previous.includes(index) !== picked.includes(index));

export const sendAnswer = async (body: AnswerSubmission) => (await postAnswer('answers', body)) === 'saved';
export const sendTaskAnswer = (body: AnswerSubmission) => postAnswer('answers/once', body);

export interface LiveResult {
    participants: number;
    picks: { choice: number; count: number }[];
    texts: { text: string; receivedAt: string }[];
}

/** Totals for one question in a live session, from `GET /quiz-api/live`. Null when the service cannot be reached. */
export const fetchLive = async (presentation: string, session: string, question: string): Promise<LiveResult | null> => {
    try {
        const params = new URLSearchParams({ presentation, session, question });
        const response = await fetch(`${QUIZ_API}/live?${params}`, { cache: 'no-store' });
        return response.ok ? ((await response.json()) as LiveResult) : null;
    } catch {
        return null;
    }
};

/**
 * Tell the service that the answer to a quiz question is on the screen: the question now counts on the leaderboard,
 * and answers that come later give no points. True when it arrived.
 */
export const revealLiveQuestion = async (presentation: string, question: string) => {
    const { code, key } = getRoom(presentation);
    try {
        const response = await fetch(`${QUIZ_API}/reveal`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ presentation, session: code, key, question }),
        });
        return response.ok;
    } catch {
        return false;
    }
};

export interface Player {
    rank: number;
    /** A made-up name ("Swift Heron") the service gives each phone; nobody types one. */
    name: string;
    score: number;
    right: number;
}

export interface Leaderboard {
    players: number;
    top: Player[];
    /** This phone, when asked for with `mine`; `questions` has its points per question whose answer has been shown. */
    you: (Player & { questions: Record<string, number> }) | null;
}

/** The scores in a live session, from `GET /quiz-api/leaderboard`. Null when the service cannot be reached. */
export const fetchLeaderboard = async (
    presentation: string,
    session: string,
    { limit = 10, mine = false }: { limit?: number; mine?: boolean } = {},
): Promise<Leaderboard | null> => {
    try {
        const params = new URLSearchParams({ presentation, session, limit: String(limit), ...(mine ? { participant: participantId() } : {}) });
        const response = await fetch(`${QUIZ_API}/leaderboard?${params}`, { cache: 'no-store' });
        return response.ok ? ((await response.json()) as Leaderboard) : null;
    } catch {
        return null;
    }
};
