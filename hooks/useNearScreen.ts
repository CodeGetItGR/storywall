import { useEffect, useState } from 'react';

// Whether an element is on screen or about a screen away from it. Once near, it stays so.
export function useNearScreen() {
    const [element, ref] = useState<HTMLElement | null>(null);
    const [near, setNear] = useState(false);
    useEffect(() => {
        if (!element || near) return;
        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), {
            rootMargin: '100% 0px',
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [element, near]);
    return { ref, near };
}
