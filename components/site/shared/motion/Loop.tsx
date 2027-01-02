'use client';

import { type ElementType, useRef } from 'react';

import { useSiteScene } from '@/components/site/shared/motion/SiteMotion';
import { SITE_MOTION_TAGS, type SiteMotionProps } from '@/components/site/shared/motion/siteMotionTags';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';
import { finishedState, moveFrames } from '@/lib/site/motion/types';

// Repeats its movement while it is on screen, or while the SiteMotion around it is. Starts over each time.
export function Loop({ as = 'div', move, ...props }: SiteMotionProps) {
    const ref = useRef<HTMLElement>(null);
    const scene = useSiteScene();
    const isOnScreen = useSiteOnScreen(ref, scene === null);
    const still = useSiteMotionStill();
    const isRunning = (scene ?? isOnScreen) && !still;
    const Tag: ElementType = SITE_MOTION_TAGS[as];

    return (
        <Tag
            {...props}
            animate={isRunning ? moveFrames(move) : finishedState(move)}
            initial={false}
            ref={ref}
            transition={isRunning ? { repeat: Infinity, ...move.transition } : { duration: 0 }}
        />
    );
}
