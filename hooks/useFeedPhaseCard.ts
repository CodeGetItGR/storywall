'use client';

import { useMemo } from 'react';

import { useEventMedia } from '@/hooks/useMedia';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { localDay } from '@/lib/datetime';
import { type JourneyPhase, journeyTimeZone } from '@/lib/eventJourney';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { type FeedPhaseCard, feedPhaseCard } from '@/lib/feedPhase';
import { upcomingScheduleDays } from '@/lib/feedSchedule';
import type { InvitationSection } from '@/lib/invitation/sections';

type PhaseCardInput = {
    event: EventDetailResponseDto;
    phase: JourneyPhase | null;
    now: number | null;
    rsvpPending: boolean;
    // The host's Feed sections, where the photo prompt lives.
    feedSections: readonly InvitationSection[];
    canPost: boolean;
};

// The one card above the first post (KAN-320) and the photo prompt's text it shows. Fetches the gallery's first page
// only after the day, when the card may show it.
export function useFeedPhaseCard({ event, phase, now, rsvpPending, feedSections, canPost }: PhaseCardInput): {
    card: FeedPhaseCard | null;
    promptText: string;
} {
    const galleryAvailable = isModuleAvailable(event.modules, 'gallery');
    const media = useEventMedia(phase === 'after' && galleryAvailable ? event.id : null);
    const loaded = media.data?.pages[0]?.page.totalElements;
    const photoCount = loaded ?? (media.isLoading ? null : 0);
    const prompt = feedSections.find((section) => section.type === 'feedPrompt');
    const promptText = prompt?.type === 'feedPrompt' ? prompt.data.text.trim() : '';

    const card = useMemo(() => {
        if (phase === null || now === null) return null;
        const at = new Date(now);
        const schedule = isModuleAvailable(event.modules, 'schedule') ? upcomingScheduleDays(event, at) : [];
        const today = localDay(at, journeyTimeZone(event));
        return feedPhaseCard({
            phase,
            rsvpPending,
            hasUpcomingSessions: schedule.length > 0,
            hasSessionsToday: schedule.some((day) => day.day === today),
            hasPhotoPrompt: promptText !== '' && canPost,
            galleryAvailable,
            photoCount,
            wishbookAvailable: isModuleAvailable(event.modules, 'wishbook'),
        });
    }, [canPost, event, galleryAvailable, now, phase, photoCount, promptText, rsvpPending]);

    return { card, promptText };
}
