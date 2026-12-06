import { i18n } from '@learning-material/deck/i18n';
import { useCallback, useEffect, useState } from 'react';
import { KNOWN_FILES, parseStoryFile, REPO, sortFiles, yamlFiles, type Story } from './stories';

const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;

export type StoriesState =
    | { state: 'loading' }
    | { state: 'error'; message: string }
    | { state: 'ready'; stories: Story[]; domains: string[]; loadedAt: Date; problems: string[] };

/** The file names, from the GitHub API so a new domain file shows up; the known list when the API says no. */
const listFiles = async (): Promise<string[]> => {
    try {
        const response = await fetch(`https://api.github.com/repos/${REPO}/contents?ref=main`, { cache: 'no-store' });
        if (!response.ok) return KNOWN_FILES;
        const files = yamlFiles(await response.json());
        return files.length ? files : KNOWN_FILES;
    } catch {
        return KNOWN_FILES;
    }
};

const load = async (): Promise<StoriesState> => {
    const files = sortFiles(await listFiles());
    const results = await Promise.all(
        files.map(async file => {
            try {
                const response = await fetch(RAW + file, { cache: 'no-store' });
                if (!response.ok) return { file, stories: [] as Story[], problem: i18n.t('{{file}}: GitHub answered {{status}}', { file, status: response.status }) };
                return { file, stories: parseStoryFile(await response.text(), file), problem: null };
            } catch (error) {
                return { file, stories: [] as Story[], problem: `${file}: ${error instanceof Error ? error.message : String(error)}` };
            }
        }),
    );
    const problems = results.flatMap(result => (result.problem ? [result.problem] : []));
    if (problems.length === results.length) return { state: 'error', message: problems[0] ?? i18n.t('No story files found.') };
    return {
        state: 'ready',
        stories: results.flatMap(result => result.stories),
        domains: results.filter(result => !result.problem).map(result => result.file.replace(/\.ya?ml$/, '')),
        loadedAt: new Date(),
        problems,
    };
};

/** One load per page; every slide that shows stories shares it. `reload` reads the repository again. */
let shared: Promise<StoriesState> | null = null;

export const useStories = (): StoriesState & { reload: () => void } => {
    const [value, setValue] = useState<StoriesState>({ state: 'loading' });
    const run = useCallback((fresh: boolean) => {
        if (fresh || !shared) shared = load();
        if (fresh) setValue({ state: 'loading' });
        let active = true;
        void shared.then(result => {
            if (active) setValue(result);
        });
        return () => {
            active = false;
        };
    }, []);
    useEffect(() => run(false), [run]);
    return { ...value, reload: () => run(true) };
};
