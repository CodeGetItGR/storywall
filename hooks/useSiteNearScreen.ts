'use client';

import { type RefObject, useEffect, useState } from 'react';

// How far from the screen a picture starts to load, as a browser does with its own lazy pictures.
const AHEAD = '1200px 0px';

// Turns true once, when the section around the element comes near the screen. Without a section it watches the element
// itself. `enabled` off: never looks.
export function useSiteNearScreen(ref: RefObject<Element | null>, enabled = true): boolean {
    const [isNear, setIsNear] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element || !enabled) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                observer.disconnect();
                setIsNear(true);
            },
            { rootMargin: AHEAD },
        );
        observer.observe(element.closest('section') ?? element);
        return () => observer.disconnect();
    }, [enabled, ref]);

    return isNear;
}
