import { useEffect, useState } from 'react';

/** Hash routes (`#/3` = slide 3), so a presentation works on any static host without rewrites. */
export const parseSlide = (hash: string): number => {
    const slide = Number(hash.replace(/^#\/?/, '').split('/')[0]);
    return Number.isInteger(slide) && slide > 0 ? slide - 1 : 0;
};

export const slideHref = (index = 0) => `#/${index + 1}`;

export const useSlideIndex = () => {
    const [index, setIndex] = useState(() => parseSlide(window.location.hash));
    useEffect(() => {
        const onChange = () => setIndex(parseSlide(window.location.hash));
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return index;
};
