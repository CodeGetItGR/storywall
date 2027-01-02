'use client';

import '@/components/event/feedBackdrop.css';

import type { ReactNode } from 'react';

import { Logo } from '@/components/common/Logo';
import { AppLink } from '@/components/ui/AppLink';
import { useFeedBackdropStrip } from '@/hooks/useFeedBackdropStrip';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// On a Save my date theme the header draws the page's own picture, lined up with it, so it hides the posts
// scrolling under it. A thin line shows at its bottom edge once the page scrolls. A cover picture fixed to the screen
// shows through its fill. The Invitation | Social Feed switch sits on the right (KAN-344); phones get its icon-only
// look, so the full logo fits beside it (owner, 2026-12-18). An event without an invitation has no switch: the countdown
// takes its place (owner, 2026-12-27).
export function Header({ modeSwitch, countdown }: { modeSwitch?: ReactNode; countdown?: ReactNode }) {
    const strip = useFeedBackdropStrip<HTMLDivElement>();
    return (
        <div ref={strip} className="sticky top-0 z-20 w-full">
            {/* The page behind the header, with its line */}
            <div aria-hidden="true" className="feed-backdrop-strip-fill bg-event" />
            {/* Header */}
            <div className="relative flex items-center justify-between gap-4 p-4 pb-2">
                <AppLink href={routes.landing} className="rounded-lg">
                    {/* Smaller beside a countdown on the narrowest phones, where 100 days or more would touch it */}
                    <Logo direction="row" wordmarkClassName={cn('on-page-wordmark h-7 w-auto xxs:h-6 xs:h-8 sm:h-8', !modeSwitch && countdown && 'max-[359px]:h-5')} />
                </AppLink>
                {/* Invitation | Social Feed, or the countdown */}
                {modeSwitch ?? countdown}
            </div>
        </div>
    );
}
