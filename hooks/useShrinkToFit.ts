'use client';

import { useEffect, useRef } from 'react';

const STEP = 0.5;

function fit(text: HTMLElement, minSize: number) {
    // With reduced motion on, the app gives everything a short transition, and a new size would be measured before it applies.
    text.style.transitionProperty = 'none';
    text.style.fontSize = '';
    if (text.scrollWidth <= text.clientWidth) return;
    let size = parseFloat(getComputedStyle(text).fontSize) || 14;
    while (text.scrollWidth > text.clientWidth && size > minSize) {
        size = Math.max(minSize, size - STEP);
        text.style.fontSize = `${size}px`;
    }
}

// Shrinks a one-line text just enough to fit its box, down to `minSize` pixels; past that its own truncation cuts it.
// `fitKey` is what the text's width depends on (its words, its font). Returns the ref for the text, whose parent sets
// the width.
export function useShrinkToFit<T extends HTMLElement>(fitKey: string, minSize: number) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const text = ref.current;
        const box = text?.parentElement;
        if (!text || !box) return undefined;
        let width = box.clientWidth;
        const refit = () => fit(text, minSize);
        refit();
        // A theme's font changes the width once it loads, which can be long after the text shows.
        document.fonts?.addEventListener('loadingdone', refit);
        if (typeof ResizeObserver === 'undefined') return () => document.fonts?.removeEventListener('loadingdone', refit);
        const observer = new ResizeObserver(() => {
            if (box.clientWidth === width) return;
            width = box.clientWidth;
            refit();
        });
        observer.observe(box);
        return () => {
            document.fonts?.removeEventListener('loadingdone', refit);
            observer.disconnect();
        };
    }, [fitKey, minSize]);

    return ref;
}
