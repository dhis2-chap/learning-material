import { useSyncExternalStore } from 'react';

// The participant's label, made by this workbook and kept in this browser. Everyone signs in to the training DHIS2 with
// the same login, so the label is what keeps one person's work apart: the Task 1 button puts it at the start of the
// decision name, and the checks find the work by it. Nobody types it, so it cannot be mistyped or chosen twice.

const LABEL_KEY = 'chap-learning:practice-label';

/** Easy to say: a word and a number, such as Heron4271. 40 words and 9000 numbers, so two of 100 people share one
 * about once in 70 trainings. */
const WORDS = ['Heron', 'Otter', 'Falcon', 'Lotus', 'Mango', 'Cedar', 'River', 'Tiger', 'Panda', 'Orchid', 'Comet', 'Maple', 'Coral', 'Willow', 'Lynx', 'Bamboo', 'Pepper', 'Sparrow', 'Jasmine', 'Gecko',
    'Banyan', 'Crane', 'Dolphin', 'Ember', 'Fern', 'Ginger', 'Harbor', 'Iris', 'Jade', 'Kestrel', 'Lagoon', 'Meadow', 'Nectar', 'Olive', 'Pebble', 'Quartz', 'Robin', 'Saffron', 'Tamarind', 'Walnut'];

export const suggestLabel = (random = Math.random) =>
    `${WORDS[Math.floor(random() * WORDS.length)]}${1000 + Math.floor(random() * 9000)}`;

/** A label as the server takes it: one word of letters (any script) and digits, 2 to 24 long. */
export const cleanLabel = (value: string) => value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '').slice(0, 24);
export const isLabel = (value: string) => /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]{1,23}$/u.test(value);
export const sameLabel = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const listeners = new Set<() => void>();
let memoryLabel = '';
const stored = () => {
    try {
        return window.localStorage.getItem(LABEL_KEY) ?? memoryLabel;
    } catch {
        return memoryLabel;
    }
};
const keep = (value: string) => {
    memoryLabel = value;
    try {
        window.localStorage.setItem(LABEL_KEY, value);
    } catch {
        // Kept for this page only.
    }
};
/** The label kept in this browser, made and kept on first read, so every slide has the same one from the start. */
const readLabel = () => {
    const label = stored();
    if (isLabel(label)) return label;
    const made = suggestLabel();
    keep(made);
    return made;
};
/** Takes back a label made in another browser, so someone who changed browser finds their work again. */
export const saveLabel = (value: string) => {
    keep(value);
    listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** The label, and a way to take back one from another browser, shared by every slide that shows it. */
export const usePracticeLabel = () => [useSyncExternalStore(subscribe, readLabel), saveLabel] as const;
