import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './pen.css';

type Point = { x: number; y: number };

// A soft marker: a lighter red, partly see-through so the text under it still shows, with blurred edges.
const COLOR = 'rgba(229, 57, 53, 0.65)';
const WIDTH = 8;
const BLUR = 3;

const drawStroke = (context: CanvasRenderingContext2D, stroke: Point[]) => {
    if (stroke.length === 0) return;
    context.beginPath();
    context.moveTo(stroke[0].x, stroke[0].y);
    // A single click draws a dot.
    if (stroke.length === 1) context.lineTo(stroke[0].x + 0.1, stroke[0].y);
    // Curves through the midpoints between points, so a quick stroke is round rather than jagged.
    for (let i = 1; i < stroke.length - 1; i++) {
        const point = stroke[i];
        const next = stroke[i + 1];
        context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    }
    if (stroke.length > 1) context.lineTo(stroke[stroke.length - 1].x, stroke[stroke.length - 1].y);
    context.stroke();
};

/**
 * A pen for marking things on a slide while presenting, like the pen in Google Slides. It draws on a layer over the
 * whole window, so clicks go to the pen and not the slide while it is on. Nothing is saved: the drawing is cleared
 * when `clearKey` changes (a new slide), when `clearCount` changes (C), and when the pen is turned off.
 * The layer is put in <body>, outside the deck: the deck is enlarged with CSS `zoom` on wide screens, which would
 * otherwise move the lines away from the pointer.
 */
export const Pen = ({ clearKey, clearCount }: { clearKey: unknown; clearCount: number }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const strokes = useRef<Point[][]>([]);

    const redraw = () => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!element || !context) return;
        const ratio = window.devicePixelRatio || 1;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, element.width, element.height);
        context.strokeStyle = COLOR;
        context.lineWidth = WIDTH;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.shadowColor = COLOR;
        context.shadowBlur = BLUR * ratio;
        strokes.current.forEach(stroke => drawStroke(context, stroke));
    };

    // Size the canvas to the window in device pixels, so lines stay sharp; keep the drawing on resize.
    useEffect(() => {
        const resize = () => {
            const element = canvas.current;
            if (!element) return;
            const ratio = window.devicePixelRatio || 1;
            element.width = Math.round(window.innerWidth * ratio);
            element.height = Math.round(window.innerHeight * ratio);
            redraw();
        };
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    useEffect(() => {
        strokes.current = [];
        redraw();
    }, [clearKey, clearCount]);

    const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        strokes.current.push([{ x: event.clientX, y: event.clientY }]);
        redraw();
    };
    const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const stroke = strokes.current[strokes.current.length - 1];
        const events = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent];
        for (const point of events) stroke.push({ x: point.clientX, y: point.clientY });
        redraw();
    };

    return createPortal(
        <canvas
            ref={canvas}
            className="pen-layer"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onContextMenu={event => event.preventDefault()}
            aria-hidden="true"
        />,
        document.body,
    );
};
