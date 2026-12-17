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
import { phaseCardTwin, SHOWS_PHASE_CARD } from '@/lib/feedPhase';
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
// leaving out RSVP while the phase card asks for it, the card's twin, and the photo prompt (it's between the posts).
function sheetSections(pageMode: FeedPageMode, frame: FeedFrame, twin: string | null, cardAsksRsvp: boolean): InvitationSection[] {
    const rsvp = frame.rsvp ? [frame.rsvp] : [];
    if (pageMode === 'feed') return [...frame.middle, ...rsvp];
    const feed = frame.feed.filter((section) => section.type !== twin && section.type !== 'feedPrompt');
    return [...frame.middle, ...(cardAsksRsvp ? [] : rsvp), ...feed];
}

// KAN-320 on the feed page: the phase card above the first post and, on phones, the bar that takes the tab bar's
// place. Both are on the Social Feed and the one page, not the Invitation, and not while the host edits.
export function useFeedPhaseParts({ event, isHost, rsvpPending: promptsRsvp, pageMode, selectMode, frame, editing }: PhasePartsInput) {
    const active = (pageMode === 'feed' || pageMode === 'single') && !editing;
    // After the event RSVP leaves the page (KAN-323), the card and the bar too.
    const rsvpPending = promptsRsvp && !isEventEnded(event);
    const { phase, now } = useFeedPhase(event);
    const { canComposePost } = useComposer();
    const phaseCard = useFeedPhaseCard({
        event,
        phase: active ? phase : null,
        now,
        rsvpPending,
        feedSections: frame.feed,
        canPost: canComposePost,
    });
    const { main, calendar } = useFeedNextStep({ event, phase: active ? phase : null, isHost, rsvpPending });
    const onSelectSection = useFeedSectionJump(pageMode, selectMode);
    // The card is off for now: nothing draws it, and nothing is left out for it.
    const card = SHOWS_PHASE_CARD ? phaseCard.card : null;
    const { promptText } = phaseCard;
    const twin = phaseCardTwin(card);
    const cardAsksRsvp = card === 'rsvp';

    const bar = useMemo(
        (): FeedBar | null =>
            active && pageMode
                ? { eventId: event.id, eventType: event.eventType, main, middle: { kind: 'compose' }, sections: sheetSections(pageMode, frame, twin, cardAsksRsvp), onSelectSection }
                : null,
        [active, cardAsksRsvp, event.eventType, event.id, frame, main, onSelectSection, pageMode, twin],
    );
    usePublishFeedBar(bar);

    return { active, card, promptText, twin, calendar };
}
