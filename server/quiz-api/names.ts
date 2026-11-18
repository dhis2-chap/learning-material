// Made-up names for the leaderboard of a live quiz: an adjective and an animal, e.g. "Swift Heron". Nobody types a
// name, so nothing personal is saved or shown. The service works a name out from the random participant id each time
// it is asked; names are not stored.
import { createHash } from 'node:crypto';

const ADJECTIVES = [
    'Amber', 'Bold', 'Brave', 'Bright', 'Calm', 'Clever', 'Cosmic', 'Curious', 'Daring', 'Eager',
    'Gentle', 'Golden', 'Happy', 'Jolly', 'Keen', 'Kind', 'Lively', 'Lucky', 'Merry', 'Mighty',
    'Nimble', 'Noble', 'Patient', 'Proud', 'Quick', 'Quiet', 'Rapid', 'Silver', 'Smart', 'Steady',
    'Sunny', 'Swift', 'Tidy', 'Trusty', 'Vivid', 'Warm', 'Wise', 'Witty', 'Young', 'Zesty',
];

const ANIMALS = [
    'Antelope', 'Badger', 'Bee', 'Buffalo', 'Camel', 'Cheetah', 'Crane', 'Dolphin', 'Eagle', 'Elephant',
    'Falcon', 'Finch', 'Flamingo', 'Fox', 'Gazelle', 'Gecko', 'Giraffe', 'Heron', 'Hippo', 'Hornbill',
    'Ibis', 'Impala', 'Jaguar', 'Kingfisher', 'Koala', 'Lemur', 'Leopard', 'Lion', 'Llama', 'Lynx',
    'Meerkat', 'Okapi', 'Oryx', 'Ostrich', 'Otter', 'Owl', 'Panda', 'Parrot', 'Pelican', 'Penguin',
    'Rhino', 'Robin', 'Seal', 'Sparrow', 'Stork', 'Tiger', 'Turtle', 'Weaver', 'Whale', 'Zebra',
];

/** How many different names there are. */
export const NAME_COUNT = ADJECTIVES.length * ANIMALS.length;

const nameAt = (index: number) => `${ADJECTIVES[Math.floor(index / ANIMALS.length) % ADJECTIVES.length]} ${ANIMALS[index % ANIMALS.length]}`;

/**
 * A name for each participant of one live session. `participants` must be in the order they joined: when two people
 * would get the same name, the one who joined later gets the next free one, so a name never changes once given.
 * Past `NAME_COUNT` people the names get a number ("Swift Heron 2").
 */
export const assignNames = (session: string, participants: string[]) => {
    const taken = new Set<number>();
    const names = new Map<string, string>();
    for (const participant of participants) {
        if (names.has(participant)) continue;
        let index = createHash('sha256').update(`${session}:${participant}`).digest().readUInt32BE(0) % NAME_COUNT;
        if (taken.size >= NAME_COUNT) {
            names.set(participant, `${nameAt(index)} ${Math.floor(names.size / NAME_COUNT) + 1}`);
            continue;
        }
        while (taken.has(index)) index = (index + 1) % NAME_COUNT;
        taken.add(index);
        names.set(participant, nameAt(index));
    }
    return names;
};
