'use client';

import { useCallback, useEffect, useRef } from 'react';

// Room for the ring around the picked item.
const EDGE = 6;

// A strip of choices that scrolls when they don't all fit. Keeps the picked one in sight without moving the page.
// The strip must be positioned (`relative`), so its items measure from it.
export function useSitePickedInView<T extends HTMLElement>(pickedIndex: number) {
    const listRef = useRef<T>(null);

    useEffect(() => {
        const list = listRef.current;
        const item = list?.children[pickedIndex];
        if (!list || !(item instanceof HTMLElement)) return;
        list.scrollTo({
            top: reveal(list.scrollTop, list.clientHeight, item.offsetTop, item.offsetHeight),
            left: reveal(list.scrollLeft, list.clientWidth, item.offsetLeft, item.offsetWidth),
        });
    }, [pickedIndex]);

    // One item further down; from the end, back to the top.
    const scrollOn = useCallback(() => {
        const list = listRef.current;
        if (!list) return;
        const [first, second] = [...list.children] as HTMLElement[];
        const isAtEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 1;
        list.scrollTo({ top: isAtEnd || !second ? 0 : list.scrollTop + second.offsetTop - first.offsetTop });
    }, []);

    return { listRef, scrollOn };
}

// The scroll position nearest to `position` that shows the whole item.
function reveal(position: number, viewSize: number, start: number, size: number): number {
    return Math.max(Math.min(position, start - EDGE), start + size + EDGE - viewSize, 0);
}
