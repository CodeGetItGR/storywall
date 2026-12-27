'use client';

import type { ReactNode } from 'react';

import { FeedQuickActions } from '@/components/feed/quickActions/FeedQuickActions';
import { useFeedQuickActions } from '@/hooks/useFeedQuickActions';
import { useVendorQuickActions } from '@/hooks/useVendorQuickActions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { cn } from '@/lib/utils';

type FeedTopBarProps = {
    event: EventDetailResponseDto;
    isHost: boolean;
    // null when the header has it (an event without an invitation), or the event has no date.
    countdown: ReactNode;
};

// The bar between the date and place row and the stories (owner, 2026-12-27): the countdown, then the quick actions.
export function FeedTopBar({ event, isHost, countdown }: FeedTopBarProps) {
    const actions = useFeedQuickActions(event);
    const tools = useVendorQuickActions(event.id, isHost);
    const hasActions = actions.length > 0 || tools.length > 0;

    if (!countdown && !hasActions) return null;

    return (
        <div className="on-page mt-1 flex min-h-15 w-full items-center gap-3 pl-4">
            {/* Countdown: in the middle when it is alone */}
            {countdown && <div className={cn('shrink-0', !hasActions && 'mx-auto pr-4')}>{countdown}</div>}
            {/* Quick actions */}
            {hasActions && <FeedQuickActions tools={tools} actions={actions} spread={!countdown} />}
        </div>
    );
}
