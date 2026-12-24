'use client';

import { useCallback, useRef, useState } from 'react';

// Less than this left to see isn't worth an arrow.
const HIDDEN_PX = 12;

// Whether the setup wizard's sheet has more under its bar, and the arrow's scroll down to it.
export function useInvitationSetupMoreBelow() {
    const body = useRef<HTMLElement | null>(null);
    const [below, setBelow] = useState(false);

    const ref = useCallback((element: HTMLElement | null) => {
        body.current = element;
        if (!element) return;
        const measure = () => setBelow(element.scrollHeight - element.clientHeight - element.scrollTop > HIDDEN_PX);
        const observer = new ResizeObserver(measure);
        // The box and what is in it: a longer form scrolls without the box changing.
        observer.observe(element);
        if (element.firstElementChild) observer.observe(element.firstElementChild);
        element.addEventListener('scroll', measure, { passive: true });
        measure();
        return () => {
            observer.disconnect();
            element.removeEventListener('scroll', measure);
        };
    }, []);

    const scrollDown = useCallback(() => {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        body.current?.scrollBy({ top: body.current.clientHeight * 0.6, behavior: calm ? 'auto' : 'smooth' });
    }, []);

    return { ref, below, scrollDown };
}
