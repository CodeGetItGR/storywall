import { useEffect, useState } from 'react';

import { closestScrollContainer } from '@/lib/scrollContainer';

// Whether an element is on screen or about a screen away from it. Once near, it stays so.
export function useNearScreen() {
    const [element, ref] = useState<HTMLElement | null>(null);
    const [near, setNear] = useState(false);
    useEffect(() => {
        if (!element || near) return;
        // The app's pages scroll inside <main>, which cuts the element off before the window's own margin would count.
        const box = closestScrollContainer(element);
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), {
            root: box.contains(document.body) ? null : box,
            rootMargin: '100% 0px',
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [element, near]);
    return { ref, near };
}
