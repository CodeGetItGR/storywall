'use client';

import { FeedScheduleRsvp } from '@/components/feed/sections/FeedScheduleRsvp';
import type { FeedScheduleItem } from '@/hooks/useFeedSchedule';
import type { FeedScheduleRsvpLink } from '@/hooks/useFeedScheduleRsvp';
import { cn } from '@/lib/utils';

// A session's time in the timeline, with the gradient Now beside it on the one under way.
export function FeedScheduleTime({ item, nowLabel }: { item: FeedScheduleItem; nowLabel: string }) {
    return (
        <>
            {item.time}
            {item.state === 'now' && <FeedScheduleNow label={nowLabel} className="ms-1.5" />}
        </>
    );
}

// The mark on the session under way.
export function FeedScheduleNow({ label, className }: { label: string; className?: string }) {
    return (
        <span
            className={cn(
                'inline-block rounded-full bg-(image:--logo) px-2 py-0.5 align-middle font-sans text-[11px] leading-normal font-semibold text-white',
                className,
            )}
        >
            {label}
        </span>
    );
}

// A session's name in the timeline.
export function FeedScheduleName({ item, titleId }: { item: FeedScheduleItem; titleId: string }) {
    return (
        <span id={titleId} className="wrap-break-word">
            {item.title}
        </span>
    );
}

const PLACE_CLASS = 'mt-0.5 text-xs opacity-70';

type FeedScheduleMoreProps = { item: FeedScheduleItem; titleId: string; rsvp: FeedScheduleRsvpLink | null; rsvpName: string; placeClassName?: string };

// Under a session's name: its place, and its RSVP button when it takes replies.
export function FeedScheduleMore({ item, titleId, rsvp, rsvpName, placeClassName = PLACE_CLASS }: FeedScheduleMoreProps) {
    if (!item.place && !rsvp) return null;

    return (
        <>
            {/* Place */}
            {item.place && <span className={cn('feed-schedule-place block wrap-break-word', placeClassName)}>{item.place}</span>}

            {/* RSVP */}
            {rsvp && <FeedScheduleRsvp {...rsvp} label={rsvpName} describedBy={titleId} className="mt-2" />}
        </>
    );
}
