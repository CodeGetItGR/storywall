'use client';

import { useCallback, useState } from 'react';

export type ElementSpan = { left: number; width: number };

// Where an element sits across the screen, kept up to date, for a bar fixed over it. null until measured.
export function useElementSpan() {
    const [span, setSpan] = useState<ElementSpan | null>(null);
    const ref = useCallback((element: HTMLElement | null) => {
        if (!element) return;
        const measure = () => {
            const { left, width } = element.getBoundingClientRect();
            if (width > 0) setSpan((current) => (current?.left === left && current.width === width ? current : { left, width }));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        // A centred column of a fixed width moves without a new size when a side panel comes or goes: its parent's size tells.
        if (element.parentElement) observer.observe(element.parentElement);
        window.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, []);

    return { ref, span };
}
