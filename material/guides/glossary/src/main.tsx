import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CssReset, CssVariables } from '@dhis2/ui';
import '@learning-material/deck/theme.css';
import { GlossaryPage } from './GlossaryPage';

// The glossary is a page to read and come back to, not slides, so it does not mount a deck. Its terms are in terms.ts.
// (src/chap-data.ts and its snapshot are what `pnpm new` made; the page shows no data.)
const container = document.getElementById('root') as HTMLElement & { reactRoot?: Root };
container.reactRoot ??= createRoot(container);
container.reactRoot.render(
    <React.StrictMode>
        <CssReset />
        <CssVariables theme spacers colors elevations />
        <GlossaryPage />
    </React.StrictMode>,
);
