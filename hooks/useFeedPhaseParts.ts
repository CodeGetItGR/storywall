'use client';

import { useMemo } from 'react';

import { usePublishFeedBar } from '@/hooks/useFeedBar';
import { useFeedNextStep } from '@/hooks/useFeedNextStep';
import { useFeedPhase } from '@/hooks/useFeedPhase';
import { useFeedPhaseCard } from '@/hooks/useFeedPhaseCard';
import { useFeedSectionJump } from '@/hooks/useFeedSectionJump';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventEnded } from '@/lib/eventLifecycle';
import type { FeedBar } from '@/lib/feedBar';
import type { FeedFrame } from '@/lib/feedLayout';
import type { FeedMode, FeedPageMode } from '@/lib/feedMode';
import { phaseCardTwin } from '@/lib/feedPhase';
import type { InvitationSection } from '@/lib/invitation/sections';
import { useComposer } from '@/providers/ComposerProvider';

type PhasePartsInput = {
    event: EventDetailResponseDto;
    isHost: boolean;
    // Today's RSVP prompt rule: this guest still has to reply.
    rsvpPending: boolean;
    pageMode: FeedPageMode | null;
    selectMode: (mode: FeedMode) => void;
    frame: FeedFrame;
    editing: boolean;
};

// The sections ☰ lists: the invitation's, in the host's order. The one page lists what it draws above the posts,
// leaving out RSVP (the phase card asks for it) and the card's twin.
function sheetSections(pageMode: FeedPageMode, frame: FeedFrame, twin: string | null): InvitationSection[] {
    if (pageMode === 'feed') return [...frame.middle, ...(frame.rsvp ? [frame.rsvp] : [])];
    return [...frame.middle, ...frame.feed.filter((section) => section.type !== twin)];
}

// KAN-320 on the feed page: the phase card above the first post and, on phones, the bar that takes the tab bar's
// place. Both are on the Social Feed and the one page, not the Invitation, and not while the host edits.
export function useFeedPhaseParts({ event, isHost, rsvpPending: promptsRsvp, pageMode, selectMode, frame, editing }: PhasePartsInput) {
    const active = (pageMode === 'feed' || pageMode === 'single') && !editing;
    // After the event RSVP leaves the page (KAN-323), the card and the bar too.
    const rsvpPending = promptsRsvp && !isEventEnded(event);
    const { phase, now } = useFeedPhase(event);
    const { canComposePost } = useComposer();
    const { card, promptText } = useFeedPhaseCard({
        event,
        phase: active ? phase : null,
        now,
        rsvpPending,
        feedSections: frame.feed,
        canPost: canComposePost,
    });
    const { main, calendar } = useFeedNextStep({ event, phase: active ? phase : null, isHost, rsvpPending });
    const onSelectSection = useFeedSectionJump(pageMode, selectMode);
    const twin = phaseCardTwin(card);

    const bar = useMemo(
        (): FeedBar | null =>
            active && pageMode
                ? { eventId: event.id, eventType: event.eventType, main, sections: sheetSections(pageMode, frame, twin), onSelectSection }
                : null,
        [active, event.eventType, event.id, frame, main, onSelectSection, pageMode, twin],
    );
    usePublishFeedBar(bar);

    return { active, card, promptText, twin, calendar };
}
