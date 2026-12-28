import type { FeedTopDesign } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventDayOf, todayFor } from '@/lib/feedMode';

export type CurtainInput = {
    design: Pick<FeedTopDesign, 'event' | 'asHost' | 'isPreview'>;
    // The design has one.
    hasCurtain: boolean;
    still: boolean;
    // The guest came by a link to one part of the page.
    isLinked?: boolean;
};

// Whether a curtain is for this viewer at all: for guests, up to the event's day. Not for hosts, in a preview, with movement
// off or for who came by a link to one part of the page.
export function curtainMayPlay({ design, hasCurtain, still, isLinked = false }: CurtainInput): boolean {
    return hasCurtain && !design.asHost && !design.isPreview && !still && !isLinked && !eventDayHasPassed(design.event);
}

// Whether the event's day is behind us, in the event's own time zone. Never without a date.
export function eventDayHasPassed(event: Pick<EventDetailResponseDto, 'schedule' | 'sessions'>, now?: number): boolean {
    const day = eventDayOf(event);
    return day !== null && todayFor(event, now) > day;
}
