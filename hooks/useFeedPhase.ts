'use client';

import { useMinuteClock } from '@/hooks/useMinuteClock';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { JourneyPhase } from '@/lib/eventJourney';
import { feedPhase } from '@/lib/feedPhase';

// The Social Feed's phase (KAN-320), moving on as the clock does. Null until the browser has the time, so the server
// and the first render draw no card and no step.
export function useFeedPhase(event: Pick<EventDetailResponseDto, 'schedule' | 'sessions'>): { phase: JourneyPhase | null; now: number | null } {
    const now = useMinuteClock();
    return { phase: now === null ? null : feedPhase(event, new Date(now)), now };
}
