'use client';

import type { ComponentProps, ReactNode } from 'react';

import { useSlidingStrip } from '@/hooks/useSlidingStrip';

type SlidingStripProps = Omit<ComponentProps<'div'>, 'ref'> & {
    // Everything twice: when the first half has passed, the second one is in its place.
    children: ReactNode;
    seconds: number;
};

// Moves sideways without end, and waits while the visitor points at it or reaches it with the keyboard.
export function SlidingStrip({ children, seconds, ...props }: SlidingStripProps) {
    const { ref, ...handlers } = useSlidingStrip(seconds);

    return (
        <div {...props} {...handlers} ref={ref}>
            {children}
        </div>
    );
}
