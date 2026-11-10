import { useEffect, useState } from 'react';

/**
 * Hash routes (`#/3` = slide 3, `#/3/2` = slide 3 at reveal step 2), so a presentation works on any static host
 * without rewrites.
 */
export const parseSlide = (hash: string): number => {
    const slide = Number(hash.replace(/^#\/?/, '').split('/')[0]);
    return Number.isInteger(slide) && slide > 0 ? slide - 1 : 0;
};

/** The reveal step in the hash; 0 when there is none. */
export const parseStep = (hash: string): number => {
    const step = Number(hash.replace(/^#\/?/, '').split('/')[1]);
    return Number.isInteger(step) && step > 0 ? step : 0;
};

export const slideHref = (index = 0, step = 0) => (step > 0 ? `#/${index + 1}/${step}` : `#/${index + 1}`);

/** Where the arrows go next: through the slide's reveal steps first, then to the neighbouring slide. */
export const stepForward = (slide: number, step: number, steps: number, count: number): [number, number] | null => {
    if (step < steps) return [slide, step + 1];
    return slide + 1 < count ? [slide + 1, 0] : null;
};
export const stepBack = (slide: number, step: number, stepsOfPrevious: number): [number, number] | null => {
    if (step > 0) return [slide, step - 1];
    return slide > 0 ? [slide - 1, stepsOfPrevious] : null;
};

export const useSlideIndex = () => {
    const [index, setIndex] = useState(() => parseSlide(window.location.hash));
    useEffect(() => {
        const onChange = () => setIndex(parseSlide(window.location.hash));
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return index;
};

export const useSlideStep = () => {
    const [step, setStep] = useState(() => parseStep(window.location.hash));
    useEffect(() => {
        const onChange = () => setStep(parseStep(window.location.hash));
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return step;
};
