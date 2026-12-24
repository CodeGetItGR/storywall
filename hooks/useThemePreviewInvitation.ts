'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { eventKeys } from '@/hooks/useEvent';
import { useFeedTop } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import { feedPageTheme } from '@/lib/feedPageTheme';

// The cover's hooks read the event by its id (useEvent): the sample event stands in, so none of them asks the API for
// an event that doesn't exist. Set while nothing watches that entry yet (before the cover mounts), as the admin's sample
// feed does (useThemeFeedEditSource).
function useSampleEventDetail(event: EventDetailResponseDto) {
    const queryClient = useQueryClient();
    const key = eventKeys.detail(event.id);
    const watched = (queryClient.getQueryCache().find({ queryKey: key })?.getObserversCount() ?? 0) > 0;
    if (!watched && queryClient.getQueryData(key) !== event) queryClient.setQueryData(key, event);
}

// The wizard's theme preview (KAN-345) as a guest sees the feed's invitation: the top drawn from the theme's layout, and
// the page behind it. The page is drawn here rather than published (useFeedPageTheme): the feed the wizard may have
// opened over keeps its own.
export function useThemePreviewInvitation(event: EventDetailResponseDto, layout: FeedLayoutView) {
    useSampleEventDetail(event);
    const view = useFeedTop(event, { document: layout.document, theme: layout.theme, media: layout.media, pageTone: layout.pageTone, slotTones: layout.slotTones, asGuest: true });
    const page = useMemo(() => feedPageTheme(event.theme, view.pageBackground, view.backdrop), [event.theme, view.pageBackground, view.backdrop]);
    // The cover reads the page's theme, as the feed's does.
    const coverEvent = useMemo(() => ({ ...event, theme: page.theme }), [event, page.theme]);
    return { view, page, coverEvent };
}
