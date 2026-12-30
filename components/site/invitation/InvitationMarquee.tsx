'use client';

import { motion } from 'framer-motion';
import { type ReactNode, useRef } from 'react';

import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useMarquee } from '@/hooks/useMarquee';
import { useSiteScrolls } from '@/hooks/useSiteScrolls';
import { cn } from '@/lib/utils';

type InvitationMarqueeProps = {
    children: ReactNode;
    className?: string;
    // The same content again, for the end of the strip. Hidden from screen readers and the keyboard.
    copy: ReactNode;
    // Names the strip, which is a keyboard stop while it scrolls by hand (with reduced motion).
    label: string;
    pausesOnHover?: boolean;
    seconds: number;
    trackClassName?: string;
};

export function InvitationMarquee({ children, className, copy, label, pausesOnHover = false, seconds, trackClassName }: InvitationMarqueeProps) {
    const ref = useRef<HTMLDivElement>(null);
    const { hover, transform } = useMarquee(ref, seconds, pausesOnHover);
    const scrolls = useSiteScrolls(ref);

    return (
        <div
            aria-label={label}
            className={cn('overflow-hidden motion-reduce:overflow-x-auto', SITE_FOCUS, className)}
            ref={ref}
            role="group"
            tabIndex={scrolls ? 0 : undefined}
            {...hover}
        >
            <motion.div className={cn('flex h-full w-max', trackClassName)} style={{ transform }}>
                {children}
                <div aria-hidden="true" className="flex h-full">
                    {copy}
                </div>
            </motion.div>
        </div>
    );
}
