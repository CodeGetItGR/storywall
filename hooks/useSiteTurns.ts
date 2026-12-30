'use client';

import { type RefObject, useEffect, useEffectEvent } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

type SiteTurns = {
    ref: RefObject<Element | null>;
    seconds: number;
    // A new value starts the count again.
    restartKey: number;
    enabled?: boolean;
    onTurn: () => void;
};

// Calls onTurn every time a scene's cycle is over, while the scene is on screen and the page moves.
export function useSiteTurns({ ref, seconds, restartKey, enabled = true, onTurn }: SiteTurns): void {
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const isRunning = enabled && isOnScreen && !still;
    const turn = useEffectEvent(onTurn);

    useEffect(() => {
        if (!isRunning) return;
        const timer = window.setInterval(() => turn(), seconds * 1000);
        return () => window.clearInterval(timer);
    }, [isRunning, restartKey, seconds]);
}
