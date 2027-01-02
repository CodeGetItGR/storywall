'use client';

import { useMemo } from 'react';

import { type FeedScheduleDayItems, useFeedScheduleDays } from '@/hooks/useFeedSchedule';
import type { EventDetailResponseDto } from '@/lib/api/types';

// Today's part of the schedule for the phase card (KAN-320): the session under way, or the next one, and the one after
// it. Past sessions have already left the schedule (useFeedScheduleDays), so today is its first day.
export function useFeedNowAndNext(event: Pick<EventDetailResponseDto, 'eventType' | 'schedule' | 'sessions'>): FeedScheduleDayItems[] {
    const days = useFeedScheduleDays(event);
    return useMemo(() => {
        const today = days[0];
        if (!today) return [];
        const now = today.items.findIndex((item) => item.state === 'now');
        const first = Math.max(now, 0);
        return [{ ...today, label: null, items: today.items.slice(first, first + 2) }];
    }, [days]);
}
