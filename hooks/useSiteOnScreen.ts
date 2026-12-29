'use client';

import { type RefObject, useEffect, useState } from 'react';

// Whether any of the element is on screen now. False until the browser has looked. `enabled` off: never looks.
export function useSiteOnScreen(ref: RefObject<Element | null>, enabled = true): boolean {
    const [isOnScreen, setIsOnScreen] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element || !enabled) return;
        const observer = new IntersectionObserver(([entry]) => setIsOnScreen(entry.isIntersecting));
        observer.observe(element);
        return () => observer.disconnect();
    }, [enabled, ref]);

    return isOnScreen;
}
