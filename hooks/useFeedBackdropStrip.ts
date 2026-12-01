'use client';

import { useLayoutEffect, useRef } from 'react';

// The element the feed's page colour is drawn on (EventThemeScope).
export const FEED_PAGE_SCOPE = '[data-event-scope]';
// How far the page scrolls, in pixels, until the strip's line shows in full.
const LINE_SCROLL = 12;

// Shows a strip's line (the sticky header's) once the page scrolls under it: how much of it shows, as the variable
// .feed-backdrop-strip-fill reads (components/event/feedBackdrop.css). It follows every scroll and resize, once a frame.
export function useFeedBackdropStrip<T extends HTMLElement>() {
    const ref = useRef<T>(null);

    useLayoutEffect(() => {
        const strip = ref.current;
        const page = strip?.closest<HTMLElement>(FEED_PAGE_SCOPE);
        if (!strip || !page) return;

        let frame = 0;
        const place = () => {
            frame = 0;
            const y = strip.getBoundingClientRect().top - page.getBoundingClientRect().top;
            strip.style.setProperty('--feed-strip-line', String(Math.min(1, Math.max(0, y / LINE_SCROLL))));
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(place);
        };

        place();
        // The page scrolls inside the app shell, not the window; scroll events don't bubble, so listen while they're captured.
        document.addEventListener('scroll', schedule, { capture: true, passive: true });
        const resize = new ResizeObserver(schedule);
        resize.observe(page);
        resize.observe(strip);
        return () => {
            document.removeEventListener('scroll', schedule, { capture: true });
            resize.disconnect();
            cancelAnimationFrame(frame);
        };
    }, []);

    return ref;
}
