'use client';

import { type ComponentProps, useRef } from 'react';

import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useSiteScrolls } from '@/hooks/useSiteScrolls';
import { cn } from '@/lib/utils';

type ScrollRowProps = Omit<ComponentProps<'ul'>, 'aria-labelledby' | 'ref' | 'tabIndex'> & {
    // The id of the heading that names it.
    labelledBy: string;
};

// A list that scrolls sideways on a small screen. While it does, the keyboard can stop on it and move it with the arrows.
export function ScrollRow({ className, labelledBy, ...props }: ScrollRowProps) {
    const ref = useRef<HTMLUListElement>(null);
    const scrolls = useSiteScrolls(ref);

    return <ul {...props} aria-labelledby={labelledBy} className={cn(SITE_FOCUS, className)} ref={ref} tabIndex={scrolls ? 0 : undefined} />;
}
