import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventDayOf, todayFor } from '@/lib/feedMode';

// Whether the event's day is behind us, in the event's own time zone. Never without a date.
export function eventDayHasPassed(event: Pick<EventDetailResponseDto, 'schedule' | 'sessions'>, now?: number): boolean {
    const day = eventDayOf(event);
    return day !== null && todayFor(event, now) > day;
}
