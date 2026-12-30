'use client';

import { type AnimationPlaybackControls, useAnimate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

const SECONDS = 48;

// Moves a strip that holds its items twice, round and round. Stops under the pointer and while a link in it has focus.
export function useQrStrip() {
    const [trackRef, animate] = useAnimate<HTMLDivElement>();
    const controls = useRef<AnimationPlaybackControls | null>(null);
    const [isHeld, setIsHeld] = useState(false);
    const isOnScreen = useSiteOnScreen(trackRef);
    const still = useSiteMotionStill();
    const isMoving = isOnScreen && !isHeld;

    useEffect(() => {
        if (still) return;
        const run = animate(
            trackRef.current,
            { transform: ['translateX(0%)', 'translateX(-50%)'] },
            { duration: SECONDS, ease: 'linear', repeat: Infinity },
        );
        controls.current = run;
        return () => {
            controls.current = null;
            run.cancel();
        };
    }, [animate, still, trackRef]);

    useEffect(() => {
        if (isMoving) controls.current?.play();
        else controls.current?.pause();
    }, [isMoving, still]);

    const hold = () => setIsHeld(true);
    const release = () => setIsHeld(false);
    return { trackRef, holdProps: { onBlur: release, onFocus: hold, onPointerEnter: hold, onPointerLeave: release } };
}
