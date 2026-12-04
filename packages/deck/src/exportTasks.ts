/**
 * Work the export waits for before it saves the pages, such as a still taken from a recording. `startExportTask`
 * returns the function that marks it done; calling it twice is harmless.
 */
let pending = 0;
const listeners = new Set<() => void>();

export const startExportTask = () => {
    pending += 1;
    let finished = false;
    return () => {
        if (finished) return;
        finished = true;
        pending -= 1;
        if (pending === 0) listeners.forEach(listener => listener());
    };
};

/** Resolves when no task is pending. */
export const exportTasksDone = () =>
    new Promise<void>(resolve => {
        if (pending === 0) return resolve();
        const listener = () => {
            listeners.delete(listener);
            resolve();
        };
        listeners.add(listener);
    });
