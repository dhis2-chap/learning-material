import { useEffect, useState } from 'react';
import { startExportTask } from './exportTasks';

/** Recordings end on their result, held for about two seconds (material/releases/RECORDING.md): the still is taken there. */
const BEFORE_END = 1;
const GIVE_UP_AFTER = 15_000;

/** The time of the still: a second before the end, or the first frame of a clip too short or of unknown length. */
export const stillTime = (duration: number) => (Number.isFinite(duration) && duration > BEFORE_END ? duration - BEFORE_END : 0);

/**
 * A recording as a still picture, for export: a printed or pictured `<video>` is often blank, and its controls would
 * show. The frame is drawn into a picture once the video has loaded; until then (or if it cannot load) an empty box
 * keeps the place.
 */
export const VideoStill = ({ src, caption }: { src: string; caption: string }) => {
    const [still, setStill] = useState<string | null>(null);
    useEffect(() => {
        const done = startExportTask();
        const video = document.createElement('video');
        let stopped = false;
        const capture = () => {
            if (stopped) return;
            try {
                // No picture (nothing decoded) keeps the empty box; so does a recording from another site, which the
                // browser does not let a page copy.
                if (!video.videoWidth || !video.videoHeight) return;
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                canvas.getContext('2d')?.drawImage(video, 0, 0);
                setStill(canvas.toDataURL('image/png'));
            } catch {
                // left as the empty box
            } finally {
                done();
            }
        };
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.addEventListener('loadeddata', () => {
            const time = stillTime(video.duration);
            if (time === 0) capture();
            else video.currentTime = time;
        }, { once: true });
        video.addEventListener('seeked', capture, { once: true });
        video.addEventListener('error', done, { once: true });
        const timer = window.setTimeout(done, GIVE_UP_AFTER);
        video.src = src;
        video.load();
        return () => {
            stopped = true;
            window.clearTimeout(timer);
            video.removeAttribute('src');
            video.load();
            done();
        };
    }, [src]);
    return still ? <img src={still} alt={caption} /> : <div className="video-still-pending" role="img" aria-label={caption} />;
};
