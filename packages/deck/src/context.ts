import { createContext, useContext } from 'react';

/** The slug of the presentation being shown, so blocks such as a saved `Quiz` know where their answers belong. */
export const PresentationSlug = createContext<string | null>(null);
export const usePresentationSlug = () => useContext(PresentationSlug);

/**
 * True while the slides are drawn for export (PDF, PowerPoint), every slide at once. A block that talks to a service,
 * plays, or shows what this browser saved (live questions, quiz picks, recordings) shows a still, neutral version then.
 */
export const Exporting = createContext(false);
export const useExporting = () => useContext(Exporting);
