import { useSyncExternalStore } from 'react';

// The participant's label, kept in this browser. Everyone signs in to the training DHIS2 with the same login, so the
// label is what keeps one person's work apart: they start their decision name with it, and the checks find it by it.

const LABEL_KEY = 'chap-learning:practice-label';

/** Short, easy to say and to type: a word and a number, such as Heron42. */
const WORDS = ['Heron', 'Otter', 'Falcon', 'Lotus', 'Mango', 'Cedar', 'River', 'Tiger', 'Panda', 'Orchid', 'Comet', 'Maple', 'Coral', 'Willow', 'Lynx', 'Bamboo', 'Pepper', 'Sparrow', 'Jasmine', 'Gecko'];

export const suggestLabel = (random = Math.random) =>
    `${WORDS[Math.floor(random() * WORDS.length)]}${10 + Math.floor(random() * 90)}`;

/** A label as the server takes it: one word of letters (any script) and digits, 2 to 24 long. */
export const cleanLabel = (value: string) => value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '').slice(0, 24);
export const isLabel = (value: string) => /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]{1,23}$/u.test(value);
export const sameLabel = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const listeners = new Set<() => void>();
let memoryLabel = '';
const readLabel = () => {
    try {
        return window.localStorage.getItem(LABEL_KEY) ?? memoryLabel;
    } catch {
        return memoryLabel;
    }
};
export const saveLabel = (value: string) => {
    memoryLabel = value;
    try {
        window.localStorage.setItem(LABEL_KEY, value);
    } catch {
        // Kept for this page only.
    }
    listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** The label and a way to change it, shared by every slide that shows it. */
export const usePracticeLabel = () => [useSyncExternalStore(subscribe, readLabel), saveLabel] as const;
