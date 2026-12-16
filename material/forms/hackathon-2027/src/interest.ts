import { i18n, N_ } from '@learning-material/deck/i18n';

// The "I am interested" form for the hackathon: what it asks, how a filled-in form is kept and sent, and how the team
// reads the answers back as rows. It is not a sign-up: the team writes to those who answer when sign-up opens.

export const FORM = 'hackathon-2027';

/** Yes, no, or not sure; empty until picked. */
export type Agent = '' | 'yes' | 'no' | 'unsure';

export interface Interest {
    name: string;
    email: string;
    /** Whether they have an AI coding agent to use. */
    agent: Agent;
    /** What they would most like to work on. */
    topic: string;
}

export const emptyInterest = (): Interest => ({ name: '', email: '', agent: '', topic: '' });

export const AGENT_LABELS: Record<Exclude<Agent, ''>, string> = { yes: N_('Yes'), no: N_('No'), unsure: N_('Not sure') };

/** Something before an @, something after it with a dot in it: enough to catch a typo, not a check that it exists. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The name and a usable email address are required: without them the team cannot write back. */
export const missing = (interest: Interest): string | null => {
    if (!interest.name.trim()) return i18n.t('Write your name.');
    if (!EMAIL.test(interest.email.trim())) return i18n.t('Write an email address we can reach you at.');
    return null;
};

/** A saved draft or a submission read back, filled in with defaults so a partial one still opens. */
export const readInterest = (value: unknown): Interest => {
    if (!value || typeof value !== 'object') return emptyInterest();
    const input = value as Partial<Interest>;
    const str = (item: unknown) => (typeof item === 'string' ? item : '');
    const agent: Agent = input.agent === 'yes' || input.agent === 'no' || input.agent === 'unsure' ? input.agent : '';
    return { name: str(input.name), email: str(input.email), agent, topic: str(input.topic) };
};

export interface Submission {
    receivedAt: string;
    participant: string;
    answers: unknown;
}

/** The latest submission for each email address: someone who sends again has changed their answers. */
export const latestPerPerson = (submissions: Submission[]) => {
    const seen = new Set<string>();
    return [...submissions]
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
        .filter(item => {
            const email = readInterest(item.answers).email.trim().toLowerCase() || item.participant;
            return !seen.has(email) && seen.add(email);
        });
};

export const COLUMNS = [N_('Name'), N_('Email'), N_('Has a coding agent'), N_('Most interested in'), N_('Sent')];

export const toRow = (submission: Submission): string[] => {
    const interest = readInterest(submission.answers);
    return [
        interest.name.trim(),
        interest.email.trim(),
        interest.agent ? i18n.t(AGENT_LABELS[interest.agent]) : '',
        interest.topic.trim(),
        submission.receivedAt.slice(0, 10),
    ];
};

const csvCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const toCsv = (rows: string[][]) =>
    [COLUMNS.map(column => i18n.t(column)), ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
