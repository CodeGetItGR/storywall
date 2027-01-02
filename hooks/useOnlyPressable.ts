'use client';

import { type RefObject, useLayoutEffect } from 'react';

// Makes everything in an element inactive (no taps, no tab stops) but the parts a selector names, as they come and go.
// inert takes everything under it with it, so it goes on what stands beside those parts, never on what holds them.
export function useOnlyPressable(ref: RefObject<HTMLElement | null>, selector: string, enabled: boolean) {
    useLayoutEffect(() => {
        const root = ref.current;
        if (!root || !enabled) return;
        let marked: Element[] = [];
        const unmark = () => marked.forEach((element) => element.removeAttribute('inert'));
        const mark = () => {
            unmark();
            marked = besides(root, selector);
            marked.forEach((element) => element.setAttribute('inert', ''));
        };
        mark();
        const observer = new MutationObserver(mark);
        observer.observe(root, { childList: true, subtree: true });
        return () => {
            observer.disconnect();
            unmark();
        };
    }, [enabled, ref, selector]);
}

// The topmost elements with none of the parts in them. One already inactive keeps its own mark.
function besides(element: Element, selector: string): Element[] {
    return Array.from(element.children).flatMap((child) => {
        if (child.matches(selector) || child.hasAttribute('inert')) return [];
        return child.querySelector(selector) ? besides(child, selector) : [child];
    });
}
