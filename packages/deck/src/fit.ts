/** Keeps rounding from adding a scroll bar, or a line cut off at the bottom of a page. */
export const FIT_MARGIN = 4;

/**
 * Zooms `content` (CSS `zoom`) so that it is no taller than `room` pixels, never below `minZoom`. A narrower zoom gives
 * the content more width, which can change its height (a picture that scales with the width), so it measures again a
 * few times (`attempts`; the export, which fits once rather than as the window changes, tries more). Returns the zoom
 * it set and whether the content still does not fit.
 */
export const fitZoom = (content: HTMLElement, room: number, minZoom: number, attempts = 4) => {
    content.style.zoom = '1';
    let zoom = 1;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
        const needed = content.scrollHeight * zoom;
        if (needed <= room - FIT_MARGIN) break;
        zoom = Math.max(minZoom, zoom * (room - FIT_MARGIN) / needed);
        content.style.zoom = String(zoom);
        if (zoom === minZoom) break;
    }
    return { zoom, overflow: content.scrollHeight * zoom > room };
};
