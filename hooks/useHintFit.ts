'use client';

import { useEffect } from 'react';

import { hintFitScale, hintWords } from '@/lib/hintFit';

const FIT = '--smd-hint-fit';

function px(value: string): number {
    return Number.parseFloat(value) || 0;
}

// The widest of the hint's words, drawn in the text's font.
function longestWord(element: HTMLElement, hint: string): number {
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) return 0;
    const style = getComputedStyle(element);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const spacing = style.letterSpacing === 'normal' ? 0 : px(style.letterSpacing);
    return Math.max(0, ...hintWords(hint, style.textTransform).map((word) => context.measureText(word).width + spacing * word.length));
}

// The width the text may take: its parent's, less its own and its parent's padding.
function room(element: HTMLElement): number {
    const parent = element.parentElement;
    if (!parent) return 0;
    const own = getComputedStyle(element);
    const around = getComputedStyle(parent);
    return parent.clientWidth - px(around.paddingLeft) - px(around.paddingRight) - px(own.paddingLeft) - px(own.paddingRight);
}

// Draws an empty text's hint smaller when one of its words is wider than the text's room, so it never breaks inside a
// word (KAN-330). Sets --smd-hint-fit on the text, which the hint's CSS reads; nothing while the text has no hint.
export function useHintFit(element: HTMLElement | null, hint: string | undefined) {
    useEffect(() => {
        if (!element || !hint || typeof OffscreenCanvas === 'undefined') return;
        const fit = () => {
            element.style.removeProperty(FIT);
            const scale = hintFitScale(longestWord(element, hint), room(element));
            if (scale < 1) element.style.setProperty(FIT, String(scale));
        };
        fit();
        const resized = new ResizeObserver(fit);
        if (element.parentElement) resized.observe(element.parentElement);
        // A theme's font arrives after the first measure.
        document.fonts?.addEventListener('loadingdone', fit);
        return () => {
            resized.disconnect();
            document.fonts?.removeEventListener('loadingdone', fit);
            element.style.removeProperty(FIT);
        };
    }, [element, hint]);
}
