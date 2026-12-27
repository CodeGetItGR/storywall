'use client';

import { useCallback, useMemo } from 'react';

import { usePublishFeedBar } from '@/hooks/useFeedBar';
import { useFeedNextStep } from '@/hooks/useFeedNextStep';
import { useFeedPhase } from '@/hooks/useFeedPhase';
import { useFeedPhaseCard } from '@/hooks/useFeedPhaseCard';
import { useFeedSectionJump } from '@/hooks/useFeedSectionJump';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventEnded } from '@/lib/eventLifecycle';
import type { FeedBar, FeedBarMiddle } from '@/lib/feedBar';
import { invitationBarMiddle } from '@/lib/feedBarSlots';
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
    // The Invitation view's middle button (KAN-344).
    canEdit: boolean;
    startEditing: () => void;
    // The event has Social Feed (the switch).
    hasSocialFeed: boolean;
};

// The sections ☰ lists: the invitation's, in the host's order. Social Feed's ☰ has none: they aren't on that view, and
// picking one would leave it (owner, 2026-12-27). The one page lists what it draws above the posts, leaving out RSVP while the phase card asks for it, the card's twin, and the photo prompt (it's between the posts).
function sheetSections(pageMode: FeedPageMode, frame: FeedFrame, twin: string | null, cardAsksRsvp: boolean): InvitationSection[] {
    if (pageMode === 'feed') return [];
    const rsvp = frame.rsvp ? [frame.rsvp] : [];
    if (pageMode === 'invitation') return [...frame.middle, ...rsvp];
    const feed = frame.feed.filter((section) => section.type !== twin && section.type !== 'feedPrompt');
    return [...frame.middle, ...(cardAsksRsvp ? [] : rsvp), ...feed];
}

// KAN-320 / KAN-344: the phase card above the first post and, on phones, the bar in the tab bar's place: on every view,
// not while the host edits.
export function useFeedPhaseParts({ event, isHost, rsvpPending: promptsRsvp, pageMode, selectMode, frame, editing, canEdit, startEditing, hasSocialFeed }: PhasePartsInput) {
    const active = pageMode !== null && !editing;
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

    const toSocialFeed = useCallback(() => selectMode('feed'), [selectMode]);
    const middle = useMemo(
        (): FeedBarMiddle =>
            pageMode === 'invitation'
                ? invitationBarMiddle({ canEdit, edit: startEditing, socialFeed: hasSocialFeed ? toSocialFeed : null })
                : { kind: 'compose' },
        [canEdit, hasSocialFeed, pageMode, startEditing, toSocialFeed],
    );

    const bar = useMemo(
        (): FeedBar | null =>
            active && pageMode
                ? {
                      eventId: event.id,
                      eventType: event.eventType,
                      main,
                      middle,
                      sections: sheetSections(pageMode, frame, twin, cardAsksRsvp),
                      // With no Social Feed, ☰ is the only way to the page, so it keeps its row.
                      showsPlaylist: pageMode !== 'invitation' || !hasSocialFeed,
                      onSelectSection,
                  }
                : null,
        [active, cardAsksRsvp, event.eventType, event.id, frame, hasSocialFeed, main, middle, onSelectSection, pageMode, twin],
    );
    usePublishFeedBar(bar);

    return { active, card, promptText, calendar };
}
