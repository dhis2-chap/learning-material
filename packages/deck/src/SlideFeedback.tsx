import { useEffect, useRef, useState } from 'react';
import { i18n } from './i18n';
import { recordThumb, sendSlideComment, slideFeedbackId, useThumbs } from './responses';

type Sending = 'idle' | 'sending' | 'sent' | 'failed';

/**
 * Under every slide: a thumb up or down on whether the slide was clear, and a comment or question to the team.
 * Saved anonymously by the answers service (see `responses.ts`) and read on `for-trainers/quiz-results`.
 */
export const SlideFeedback = ({ presentation, title }: { presentation: string; title: string }) => {
    const thumb = useThumbs(presentation)[slideFeedbackId(title)];
    const [open, setOpen] = useState(false);
    const [text, setText] = useState('');
    const [sending, setSending] = useState<Sending>('idle');
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        const onPointer = (event: PointerEvent) => {
            if (!box.current?.contains(event.target as Node)) setOpen(false);
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('pointerdown', onPointer);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pointerdown', onPointer);
        };
    }, [open]);

    const submit = async () => {
        const comment = text.trim();
        if (!comment) return;
        setSending('sending');
        const arrived = await sendSlideComment(presentation, title, comment);
        setSending(arrived ? 'sent' : 'failed');
        if (arrived) setText('');
    };

    return (
        <div className="slide-feedback" ref={box}>
            <button
                type="button"
                className="feedback-button"
                aria-pressed={thumb === 1}
                aria-label={i18n.t('This slide was clear')}
                title={i18n.t('This slide was clear')}
                onClick={() => thumb !== 1 && recordThumb(presentation, title, 1)}
            >
                👍
            </button>
            <button
                type="button"
                className="feedback-button"
                aria-pressed={thumb === 0}
                aria-label={i18n.t('This slide was not clear')}
                title={i18n.t('This slide was not clear')}
                onClick={() => thumb !== 0 && recordThumb(presentation, title, 0)}
            >
                👎
            </button>
            <button type="button" className="feedback-button" aria-expanded={open} onClick={() => setOpen(on => !on)}>
                {i18n.t('Comment')}
            </button>
            {open && (
                <form
                    className="feedback-popover"
                    onSubmit={event => {
                        event.preventDefault();
                        void submit();
                    }}
                >
                    <label htmlFor="slide-feedback-text"><strong>{i18n.t('Comment or question on this slide')}</strong></label>
                    <textarea
                        id="slide-feedback-text"
                        value={text}
                        onChange={event => {
                            setText(event.target.value);
                            setSending('idle');
                        }}
                        rows={4}
                        maxLength={2000}
                        autoFocus
                    />
                    <div className="feedback-popover-actions">
                        <span className="muted" aria-live="polite">
                            {sending === 'sent' ? i18n.t('Sent. Thank you.') : sending === 'failed' ? i18n.t('Could not send it. Try again.') : i18n.t('Anonymous. The Chap team reads it.')}
                        </span>
                        <button type="submit" className="button button-primary" disabled={!text.trim() || sending === 'sending'}>{i18n.t('Send')}</button>
                    </div>
                </form>
            )}
        </div>
    );
};
