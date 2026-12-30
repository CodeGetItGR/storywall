'use client';

import { motion } from 'framer-motion';
import { type ReactNode, useRef } from 'react';

import { useMarquee } from '@/hooks/useMarquee';
import { cn } from '@/lib/utils';

type InvitationMarqueeProps = {
    children: ReactNode;
    className?: string;
    // The same content again, for the end of the strip. Hidden from screen readers and the keyboard.
    copy: ReactNode;
    pausesOnHover?: boolean;
    seconds: number;
    trackClassName?: string;
};

export function InvitationMarquee({ children, className, copy, pausesOnHover = false, seconds, trackClassName }: InvitationMarqueeProps) {
    const ref = useRef<HTMLDivElement>(null);
    const { hover, transform } = useMarquee(ref, seconds, pausesOnHover);

    return (
        <div className={cn('overflow-hidden motion-reduce:overflow-x-auto', className)} ref={ref} {...hover}>
            <motion.div className={cn('flex h-full w-max', trackClassName)} style={{ transform }}>
                {children}
                <div aria-hidden="true" className="flex h-full">
                    {copy}
                </div>
            </motion.div>
        </div>
    );
}
