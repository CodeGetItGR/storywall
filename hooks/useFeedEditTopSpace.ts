'use client';

import { useCallback, useRef } from 'react';

const VAR = '--feed-edit-top';

// How tall edit mode's buttons over the first section are (what is above the row, and the row), for that section's
// background to reach up behind them. Written straight on the sections' box, before it shows, and kept up to date: a save
// error makes the row taller.
export function useFeedEditTopSpace() {
    const above = useRef<HTMLElement | null>(null);
    const row = useRef<HTMLElement | null>(null);
    const box = useRef<HTMLElement | null>(null);

    const measure = useCallback(() => {
        const height = (above.current?.offsetHeight ?? 0) + (row.current?.offsetHeight ?? 0);
        box.current?.style.setProperty(VAR, `${height}px`);
    }, []);
    const watch = useCallback(
        (element: HTMLElement | null) => {
            measure();
            if (!element) return;
            const observer = new ResizeObserver(measure);
            observer.observe(element);
            return () => observer.disconnect();
        },
        [measure],
    );

    const aboveRef = useCallback(
        (element: HTMLElement | null) => {
            above.current = element;
            const stop = watch(element);
            return () => {
                stop?.();
                above.current = null;
                measure();
            };
        },
        [measure, watch],
    );
    const rowRef = useCallback(
        (element: HTMLElement | null) => {
            row.current = element;
            return watch(element);
        },
        [watch],
    );
    const boxRef = useCallback(
        (element: HTMLElement | null) => {
            box.current = element;
            measure();
        },
        [measure],
    );

    return { aboveRef, rowRef, boxRef };
}
