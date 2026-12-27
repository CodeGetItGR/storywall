import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

type WishFormOptions = {
    maxLength: number;
    // Rejects when the wish couldn't be sent.
    onSend: (message: string) => Promise<void>;
};
type Progress = { step: 'writing' | 'sending' | 'sent' | 'failed'; error: unknown };

const WRITING: Progress = { step: 'writing', error: null };

// As tall as what is written in it, up to the most its styles allow.
function grow(box: HTMLTextAreaElement) {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
}

// The one field a guest writes a wish in: what is in it, and how sending it goes.
export function useWishForm({ maxLength, onSend }: WishFormOptions) {
    const [message, setMessage] = useState('');
    const [{ step, error }, setProgress] = useState(WRITING);
    const field = useRef<HTMLTextAreaElement>(null);

    useLayoutEffect(() => {
        if (field.current) grow(field.current);
    }, [message]);
    // On a phone that is turned the same text takes more lines, or fewer.
    useEffect(() => {
        const box = field.current;
        if (!box) return;
        let width = box.clientWidth;
        let frame = 0;
        const resized = new ResizeObserver(() => {
            if (box.clientWidth === width) return;
            width = box.clientWidth;
            // In the next frame: changed at once, it would change size while it is being told of.
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => grow(box));
        });
        resized.observe(box);
        return () => {
            resized.disconnect();
            cancelAnimationFrame(frame);
        };
    }, []);

    function change(event: React.ChangeEvent<HTMLTextAreaElement>) {
        setMessage(event.target.value.slice(0, maxLength));
        // The note was about the wish before this one. Why the last one failed stays until the next try.
        if (step === 'sent') setProgress(WRITING);
    }

    async function submit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (step === 'sending') return;
        const wish = message.trim();
        if (!wish) {
            field.current?.focus();
            return;
        }
        setProgress({ step: 'sending', error: null });
        try {
            await onSend(wish);
        } catch (failure) {
            setProgress({ step: 'failed', error: failure });
            return;
        }
        setMessage('');
        setProgress({ step: 'sent', error: null });
        // Where a tap on the button leaves the focus in the field, the phone's keyboard would hide the wish that comes.
        field.current?.blur();
    }

    return { field, message, change, submit, isSending: step === 'sending', isSent: step === 'sent', error };
}
