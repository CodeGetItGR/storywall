import { animate, type AnimationPlaybackControls } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

// Slides an element half its width to the left, again and again. It keeps its place while it waits: off screen, or under
// the visitor's pointer or keyboard focus.
export function useSlidingStrip(seconds: number) {
    const ref = useRef<HTMLDivElement>(null);
    const slide = useRef<AnimationPlaybackControls | null>(null);
    const [isHeld, setIsHeld] = useState(false);
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const isRunning = isOnScreen && !isHeld;

    useEffect(() => {
        if (still || !ref.current) return;
        const controls = animate(ref.current, { x: ['0%', '-50%'] }, { duration: seconds, ease: 'linear', repeat: Infinity, autoplay: false });
        slide.current = controls;
        return () => {
            controls.cancel();
            slide.current = null;
        };
    }, [seconds, still]);

    useEffect(() => {
        if (isRunning) slide.current?.play();
        else slide.current?.pause();
    }, [isRunning, still]);

    const hold = () => setIsHeld(true);
    const release = () => setIsHeld(false);
    return { ref, onBlur: release, onFocus: hold, onPointerEnter: hold, onPointerLeave: release };
}
