'use client';

import { type RefObject, useEffect, useState } from 'react';

const SHARE_ON_SCREEN = 0.15;

type AppearPhase = 'finished' | 'waiting' | 'playing';

// A piece that is on screen when the page wakes up stays as the server drew it, so nothing flashes away. One further
// down waits, then plays once when 15% of it shows. Not for a piece longer than six screens: 15% of it never shows.
export function useSiteAppear(ref: RefObject<Element | null>): AppearPhase {
    const [phase, setPhase] = useState<AppearPhase>('finished');

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        let isFirstReport = true;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (isFirstReport) {
                    isFirstReport = false;
                    if (entry.isIntersecting) observer.disconnect();
                    else setPhase('waiting');
                    return;
                }
                if (entry.intersectionRatio < SHARE_ON_SCREEN) return;
                observer.disconnect();
                setPhase('playing');
            },
            { threshold: [0, SHARE_ON_SCREEN] },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [ref]);

    return phase;
}
