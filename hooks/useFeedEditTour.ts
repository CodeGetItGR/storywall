'use client';

import { useCallback, useMemo } from 'react';

import { useEditorTour } from '@/hooks/useEditorTour';
import { FEED_TOUR_SEEN_KEY, FEED_TOUR_STEPS, feedTourPhotoTools, type FeedTourStep, feedTourSteps } from '@/lib/feedEditTour';
import type { InvitationSection } from '@/lib/invitation/sections';

type UseFeedEditTourOptions = {
    // Hosts only: off while an admin edits a theme's feed version.
    enabled: boolean;
    // The blocks edit mode draws.
    sections: readonly InvitationSection[];
    // The theme's frame on the cover.
    coverFrame: boolean;
};

const isOnPage = (selector: string) => document.querySelector(selector) !== null;

// The feed editor's tour (KAN-339): it opens by itself the first time this browser opens edit mode, and start is the
// "?" in edit mode's row. Which steps show is read as it starts, from what edit mode has drawn by then.
export function useFeedEditTour({ enabled, sections, coverFrame }: UseFeedEditTourOptions) {
    const photoTools = useMemo(() => feedTourPhotoTools({ sections, coverFrame }), [sections, coverFrame]);
    const pick = useCallback(() => feedTourSteps(photoTools, isOnPage), [photoTools]);
    const tour = useEditorTour<FeedTourStep>({ autoStart: enabled, steps: FEED_TOUR_STEPS, seenKey: FEED_TOUR_SEEN_KEY, pick });
    return { tour, photoTools, start: enabled ? tour.start : undefined };
}
