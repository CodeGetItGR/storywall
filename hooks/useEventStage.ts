import { animate } from 'framer-motion';
import { type PointerEvent, type SyntheticEvent, useEffect, useMemo, useRef } from 'react';

import { useEventTurns } from '@/hooks/useEventTurns';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { EVENT_SECONDS } from '@/lib/site/motion/socialFeed/events';
import { swipeStep } from '@/lib/site/socialFeed/swipe';

// The card shakes a little when the visitor picks an event.
const SHAKE = [0, -1, 1, -1, 1, -1, 1, 0].map((side) => `translateX(${side * 3}px) rotate(${side * 0.15}deg)`);

// The events that take turns, with a pick, a swipe across the card, and the shake that answers them.
export function useEventStage(count: number) {
    const isWide = useMediaQuery('(min-width: 901px)');
    const { isPicked, isPlaying, leaving, pick, ref, shown, step } = useEventTurns({ count, seconds: EVENT_SECONDS / (isWide ? 1.15 : 1.3) });
    const cardRef = useRef<HTMLDivElement>(null);
    const press = useRef<{ x: number; y: number } | null>(null);
    const still = useSiteMotionStill();

    useEffect(() => {
        if (!isPicked || still || !cardRef.current) return;
        const shake = animate(cardRef.current, { transform: SHAKE }, { duration: 0.5, ease: 'easeOut' });
        return () => shake.cancel();
    }, [isPicked, shown, still]);

    const turn = useMemo(() => ({ isPicked, isPlaying, leaving, shown }), [isPicked, isPlaying, leaving, shown]);
    const handlePick = (event: SyntheticEvent<HTMLInputElement>) => pick(Number(event.currentTarget.dataset.index));
    const handlePointerDown = (event: PointerEvent) => {
        press.current = { x: event.clientX, y: event.clientY };
    };
    const handlePointerUp = (event: PointerEvent) => {
        const from = press.current;
        press.current = null;
        if (from) step(swipeStep(from, { x: event.clientX, y: event.clientY }));
    };

    return { cardRef, handlePick, handlePointerDown, handlePointerUp, isPicked, ref, turn };
}
