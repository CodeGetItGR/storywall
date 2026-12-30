'use client';

import { animate, useMotionValue, useTransform } from 'framer-motion';
import { type PointerEvent, type RefObject, useCallback, useEffect, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

// A strip holding its content twice, moving by one copy every `seconds`, so it never ends. It waits off screen and, when
// `pausesOnHover`, under the mouse, and goes on from where it stopped.
export function useMarquee(ref: RefObject<Element | null>, seconds: number, pausesOnHover: boolean) {
    const [isHovered, setIsHovered] = useState(false);
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const isRunning = isOnScreen && !still && !(isHovered && pausesOnHover);
    const copies = useMotionValue(0);
    const transform = useTransform(copies, (moved) => `translateX(${(moved % 1) * -50}%)`);

    useEffect(() => {
        if (!isRunning) return;
        const from = copies.get() % 1;
        const controls = animate(copies, [from, from + 1], { duration: seconds, ease: 'linear', repeat: Infinity });
        return () => controls.stop();
    }, [copies, isRunning, seconds]);

    // A finger has no "away", so it would never start again.
    const onPointerEnter = useCallback((event: PointerEvent) => setIsHovered(event.pointerType === 'mouse'), []);
    const onPointerLeave = useCallback(() => setIsHovered(false), []);

    return { hover: { onPointerEnter, onPointerLeave }, transform };
}
