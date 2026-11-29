'use client';

import { useEffect, useRef, useState } from 'react';

// A card counts as in view once most of it shows.
const IN_VIEW = 0.6;
const FIRST: ReadonlySet<number> = new Set([0]);

// The Graduates cards' track (KAN-306): which cards are in view, for the dots under it. A wide screen can show two
// at once. Without IntersectionObserver (tests, server) the first card stays the one in view.
export function useGraduateCards(count: number) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [inView, setInView] = useState<ReadonlySet<number>>(FIRST);

    useEffect(() => {
        const track = trackRef.current;
        if (!track || count < 2 || typeof IntersectionObserver === 'undefined') return;
        const cards = Array.from(track.children);
        const showing = new Set<number>();
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const index = cards.indexOf(entry.target);
                    // The callback runs as a card crosses the line, so its ratio can sit a hair under it.
                    if (entry.intersectionRatio >= IN_VIEW - 0.01) showing.add(index);
                    else showing.delete(index);
                }
                // Mid-swipe no card may be mostly in view: the dots stay where they were.
                if (showing.size > 0) setInView(new Set([...showing].sort((a, b) => a - b)));
            },
            { root: track, threshold: IN_VIEW },
        );
        for (const card of cards) observer.observe(card);
        return () => observer.disconnect();
    }, [count]);

    return { trackRef, inView };
}
