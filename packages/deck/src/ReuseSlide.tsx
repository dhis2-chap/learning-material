import { useEffect, useState } from 'react';
import './edit-text.css';
import type { Presentation, Slide } from './types';

/** `session-1` → `session1`, `metrics-together` → `metricsTogether`: the name a slug is imported as. */
export const importName = (slug: string) => slug.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());

const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** The code that puts `slide` into another presentation, with the dependency it needs. */
export const reuseCode = (presentation: Presentation, slide: Slide) => {
    const name = importName(presentation.slug);
    return [
        `// package.json dependencies: "@learning-material/${presentation.slug}": "workspace:*", then pnpm install`,
        `import { takeSlides } from '@learning-material/deck';`,
        `import { presentation as ${name} } from '@learning-material/${presentation.slug}/slides';`,
        `// in slides, into part 0 of your deck:`,
        `...takeSlides(${name}, [${quote(slide.title)}], 0),`,
    ].join('\n');
};

/** Development only (`pnpm dev`): copies the code that puts the slide shown into another presentation. */
export const ReuseSlide = ({ presentation, slide }: { presentation: Presentation; slide: Slide }) => {
    const [status, setStatus] = useState<{ text: string; saved: boolean }>();
    useEffect(() => {
        if (!status) return;
        const timer = setTimeout(() => setStatus(undefined), status.saved ? 4000 : 8000);
        return () => clearTimeout(timer);
    }, [status]);
    const copy = () => {
        const code = reuseCode(presentation, slide);
        navigator.clipboard.writeText(code).then(
            () => setStatus({ text: `Copied the code that puts "${slide.title}" into another presentation.`, saved: true }),
            () => setStatus({ text: `Could not copy. The code:\n${code}`, saved: false }),
        );
    };
    return (
        <>
            <button type="button" className="icon-button" onClick={copy} title="Copy the code that puts this slide into another presentation">
                Reuse slide
            </button>
            {status && <p className={status.saved ? 'edit-text-status edit-text-saved' : 'edit-text-status'} role="status" style={{ whiteSpace: 'pre-wrap' }}>{status.text}</p>}
        </>
    );
};
