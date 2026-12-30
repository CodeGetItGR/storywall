'use client';

import { type ElementType, useRef } from 'react';

import { SITE_MOTION_TAGS, type SiteMotionProps } from '@/components/site/shared/motion/siteMotionTags';
import { useSiteAppear } from '@/hooks/useSiteAppear';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { finishedState } from '@/lib/site/motion/types';

// Plays its movement once, when the visitor reaches it.
export function Appear({ as = 'div', move, ...props }: SiteMotionProps) {
    const ref = useRef<HTMLElement>(null);
    const phase = useSiteAppear(ref);
    const still = useSiteMotionStill();
    const Tag: ElementType = SITE_MOTION_TAGS[as];

    const isPlaying = phase === 'playing' && !still;
    const waiting = phase === 'waiting' && !still ? move.initial : undefined;

    return (
        <Tag
            {...props}
            animate={isPlaying ? move.animate : (waiting ?? finishedState(move))}
            initial={false}
            ref={ref}
            transition={isPlaying ? move.transition : { duration: 0 }}
        />
    );
}
