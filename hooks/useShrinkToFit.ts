'use client';

import { useEffect, useRef } from 'react';

import { declaresWrongXHeight } from '@/lib/fontXHeight';

const STEP = 0.5;

// Below the smallest part of a pixel that browsers lay out (1/64), so only their rounding is let through.
const ROUNDING = 0.01;

// scrollWidth and clientWidth are whole pixels: a line half a pixel too wide seems to fit, and the browser cuts it.
function isTooWide(text: HTMLElement) {
    const available = text.getBoundingClientRect().width;
    // min-width, since a flex row squeezes any other width back into the box.
    text.style.minWidth = 'max-content';
    const needed = text.getBoundingClientRect().width;
    text.style.minWidth = '';
    return needed > available + ROUNDING;
}

function fit(text: HTMLElement, minSize: number) {
    // With reduced motion on, the app gives everything a short transition, and a new size would be measured before it applies.
    text.style.transitionProperty = 'none';
    text.style.fontSize = '';
    // First the size the text is drawn at, then whether it fits.
    text.style.fontSizeAdjust = '';
    if (declaresWrongXHeight(text)) text.style.fontSizeAdjust = 'none';
    if (!isTooWide(text)) return;
    let size = parseFloat(getComputedStyle(text).fontSize) || 14;
    do {
        size = Math.max(minSize, size - STEP);
        text.style.fontSize = `${size}px`;
    } while (size > minSize && isTooWide(text));
}

// Shrinks a one-line text just enough to fit its box, down to `minSize` pixels; past that its own truncation cuts it.
// A font whose file gives a wrong x-height goes without the text's font-size-adjust, which would draw it far too big.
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
