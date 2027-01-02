import type { ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedTick } from '@/components/site/socialFeed/FeedTick';
import { cn } from '@/lib/utils';

const BADGE = cn(
    SITE_SERIF,
    'flex w-fit items-center gap-2.75 rounded-full pt-2 pr-5.5 pb-2.25 pl-2 text-[27px] leading-[1.2] font-normal tracking-[-.005em] whitespace-nowrap max-[359px]:text-[23px]',
);

type BadgeProps = { children: ReactNode; className?: string };

// Names the half of a section that shows life without StoryWall.
export function WithoutBadge({ children, className }: BadgeProps) {
    return (
        <h3 className={cn(BADGE, 'bg-[#d8d6d3] text-[#5a554f]', className)}>
            <svg aria-hidden="true" className="size-8.75 flex-none" viewBox="0 0 32 32">
                <circle cx="16" cy="16" fill="#a8a39d" r="16" />
                <path d="M11 11l10 10M21 11L11 21" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="3.4" />
            </svg>
            {children}
        </h3>
    );
}

// And the half that shows it with StoryWall: its tick draws itself.
export function WithBadge({ children, className }: BadgeProps) {
    return (
        <h3 className={cn(BADGE, 'bg-[linear-gradient(95deg,#ec5767,#f58f45)] text-white shadow-[0_14px_26px_-14px_rgba(236,95,90,.9)]', className)}>
            <span aria-hidden="true" className="relative size-8.75 flex-none rounded-full bg-white">
                <FeedTick d="M9.5 16.5l4.7 4.7 8.6-9.4" duration={5} stroke="#ea5d5f" strokeWidth="3.4" />
            </span>
            {children}
        </h3>
    );
}
