import { createContext, useContext } from 'react';

/** The slug of the presentation being shown, so blocks such as a saved `Quiz` know where their answers belong. */
export const PresentationSlug = createContext<string | null>(null);
export const usePresentationSlug = () => useContext(PresentationSlug);
