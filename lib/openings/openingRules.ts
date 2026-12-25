import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventDayOf, todayFor } from '@/lib/feedMode';
import type { OpeningId } from '@/lib/openings/openings';

export type OpeningVisit = {
    // The event's opening, as far as the page knows it.
    opening: OpeningId | null;
    // The page shows the Invitation and nobody is editing it.
    invitation: boolean;
    // Hosts and co-hosts.
    isHost: boolean;
    // The viewer's role and the saved layout have loaded.
    settled: boolean;
    // This device has opened or skipped it; undefined until the browser has looked.
    seen: boolean | undefined;
    dayPassed: boolean;
    // The link leads to one section or post.
    linked: boolean;
};

// 'wait': it may play, but something isn't known yet, so the page keeps its loading state.
export type OpeningDecision = 'play' | 'wait' | 'no';

export function decideOpening({ opening, invitation, isHost, settled, seen, dayPassed, linked }: OpeningVisit): OpeningDecision {
    if (!invitation || linked || dayPassed || seen) return 'no';
    if (settled && (isHost || !opening)) return 'no';
    return settled && seen === false ? 'play' : 'wait';
}

// In the event's time zone. An event with no date hasn't passed.
export function eventDayHasPassed(event: Pick<EventDetailResponseDto, 'schedule' | 'sessions'>, now?: number): boolean {
    const day = eventDayOf(event);
    return day !== null && todayFor(event, now) > day;
}
