'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo } from 'react';

import { useEditorTour } from '@/hooks/useEditorTour';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import { useInvitationTypographyPresets } from '@/hooks/useInvitationTypographyPresets';
import { FEED_TOUR_SEEN_KEY, FEED_TOUR_STEPS, FEED_TOUR_STEPS_AUTOSAVED, feedTourExtras, feedTourPhotoTools, type FeedTourStep, feedTourSteps } from '@/lib/feedEditTour';
import { readyTextLanguage } from '@/lib/invitation/readyTexts';
import type { InvitationSection } from '@/lib/invitation/sections';

type UseFeedEditTourOptions = {
    // Hosts only: off while an admin edits a theme's feed version.
    enabled: boolean;
    // Something is open over the page already (the Theme sheet): the tour doesn't open by itself until it closes.
    waiting?: boolean;
    // The blocks edit mode draws.
    sections: readonly InvitationSection[];
    // The theme's frame on the cover.
    coverFrame: boolean;
    // Edit mode draws the blocks in their Save my date look (where the height bar sits).
    look?: boolean;
    // The event's type, whose ready-made texts the invitation text block offers.
    eventType?: string | null;
    // The feed wears a Save my date design: the Theme sheet then offers the event type's font pairings.
    onDesign?: boolean;
    // Edit mode saves by itself: the tour ends on Publish, not Save.
    autosaves?: boolean;
};

const isOnPage = (selector: string) => document.querySelector(selector) !== null;

// The feed editor's tour (KAN-339): it opens by itself the first time this browser opens edit mode, and start is the
// "?" in edit mode's row. Which steps show is read as it starts, from what edit mode has drawn by then. The newer tools'
// rows (KAN-343) follow the page as it is.
export function useFeedEditTour({
    enabled,
    waiting = false,
    sections,
    coverFrame,
    look = false,
    eventType = null,
    onDesign = false,
    autosaves = false,
}: UseFeedEditTourOptions) {
    const steps = autosaves ? FEED_TOUR_STEPS_AUTOSAVED : FEED_TOUR_STEPS;
    const photoTools = useMemo(() => feedTourPhotoTools({ sections, coverFrame }), [sections, coverFrame]);
    const pick = useCallback(() => feedTourSteps(photoTools, isOnPage, steps), [photoTools, steps]);
    const tour = useEditorTour<FeedTourStep>({ autoStart: enabled && !waiting, steps, seenKey: FEED_TOUR_SEEN_KEY, pick });

    // The same list the invitation text block's settings read, so it is fetched once for both.
    const hasInvitationText = sections.some((section) => section.type === 'invitation');
    const readyTexts = useInvitationReadyTexts(eventType, readyTextLanguage(useLocale()), enabled && hasInvitationText);
    const hasReadyTexts = (readyTexts.data?.length ?? 0) > 0;
    // The same pairings the Theme sheet reads, so they are fetched once for both.
    const pairings = useInvitationTypographyPresets(eventType ?? '', { enabled: enabled && onDesign && Boolean(eventType) });
    const hasFontPairings = (pairings.data?.length ?? 0) > 0;
    const extras = useMemo(
        () => feedTourExtras({ sections, look, hasReadyTexts, onDesign, hasFontPairings }),
        [sections, look, hasReadyTexts, onDesign, hasFontPairings],
    );

    return { tour, photoTools, extras, start: enabled ? tour.start : undefined };
}
