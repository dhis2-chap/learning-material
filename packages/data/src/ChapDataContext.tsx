import { createContext, useContext, type ReactNode } from 'react';
import type { ChapSharedData } from './chapRequests';

const ChapDataContext = createContext<Partial<ChapSharedData> | null>(null);

/**
 * Hands a presentation's saved Chap data (`chap.data` from its `src/chap-data.ts`) to the slides inside it, so a slide
 * from the library shows the snapshot of the presentation it is in.
 */
export const ChapDataProvider = ({ data, children }: { data: Partial<ChapSharedData>; children: ReactNode }) => (
    <ChapDataContext.Provider value={data}>{children}</ChapDataContext.Provider>
);

/** The presentation's saved Chap data. Empty outside a `ChapDataProvider`. */
export const useChapData = (): Partial<ChapSharedData> => useContext(ChapDataContext) ?? {};
