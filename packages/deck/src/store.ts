import { useSyncExternalStore } from 'react';

/**
 * State shared between slides of one presentation (a picked baseline, a chosen year), so the presenter
 * does not have to repeat a choice on the next slide. Lives in memory; a reload starts fresh.
 */
export const createSharedState = <T extends object>(initial: T) => {
    let state = initial;
    const listeners = new Set<() => void>();
    const subscribe = (listener: () => void) => {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    };
    const update = (next: Partial<T>) => {
        state = { ...state, ...next };
        listeners.forEach(listener => listener());
    };
    return () => [useSyncExternalStore(subscribe, () => state), update] as const;
};
