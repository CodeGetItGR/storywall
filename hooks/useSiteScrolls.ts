'use client';

import { type RefObject, useEffect, useState } from 'react';

// Whether a row has more than it shows and the visitor can scroll it sideways. False until the browser has looked.
export function useSiteScrolls(ref: RefObject<Element | null>): boolean {
    const [scrolls, setScrolls] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const update = () => {
            const canScroll = /auto|scroll/.test(getComputedStyle(element).overflowX);
            setScrolls(canScroll && element.scrollWidth > element.clientWidth + 1);
        };
        update();
        const resized = new ResizeObserver(update);
        resized.observe(element);
        return () => resized.disconnect();
    }, [ref]);

    return scrolls;
}
