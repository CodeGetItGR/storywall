'use client';

import { useCallback } from 'react';

// Keeps an element's height in a CSS variable on the page, for something elsewhere that has to sit clear of it.
export function usePublishedHeight(variable: `--${string}`) {
    return useCallback(
        (element: HTMLElement | null) => {
            if (!element) return;
            const root = document.documentElement;
            const publish = () => root.style.setProperty(variable, `${element.offsetHeight}px`);
            publish();
            const observer = new ResizeObserver(publish);
            observer.observe(element, { box: 'border-box' });
            return () => {
                observer.disconnect();
                root.style.removeProperty(variable);
            };
        },
        [variable],
    );
}
