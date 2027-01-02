'use client';

import type React from 'react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

type InlineFieldInput = {
    value: string;
    // One line: Enter ends the typing instead of starting a new line.
    singleLine: boolean;
    onChange: (value: string) => void;
    onDone?: () => void;
};

// One of the event's own texts on the feed, typed in place (KAN-279): a tap or Enter opens a box that grows with
// its text; leaving it, Escape, or Enter on a one-line text closes it.
export function useFeedInlineField({ value, singleLine, onChange, onDone }: InlineFieldInput) {
    const [active, setActive] = useState(false);
    const boxRef = useRef<HTMLTextAreaElement | null>(null);

    // The box is as tall as its text, so the page doesn't jump while typing.
    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!active || !box) return;
        box.style.height = 'auto';
        box.style.height = `${box.scrollHeight}px`;
    }, [active, value]);

    // Opening puts the caret at the end of the text.
    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!active || !box) return;
        box.focus();
        box.setSelectionRange(box.value.length, box.value.length);
    }, [active]);

    const open = useCallback(() => setActive(true), []);
    const close = useCallback(() => {
        setActive(false);
        onDone?.();
    }, [onDone]);

    const openWithKey = useCallback(
        (event: React.KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            open();
        },
        [open],
    );
    const change = useCallback(
        (event: React.ChangeEvent<HTMLTextAreaElement>) => onChange(singleLine ? event.target.value.replace(/\n/g, ' ') : event.target.value),
        [onChange, singleLine],
    );
    const keyDown = useCallback(
        (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (event.key === 'Escape' || (singleLine && event.key === 'Enter')) {
                event.preventDefault();
                close();
            }
        },
        [close, singleLine],
    );

    return { active, boxRef, open, openWithKey, change, keyDown, close };
}
