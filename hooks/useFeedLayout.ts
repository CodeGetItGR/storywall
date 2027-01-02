'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useFeedStart } from '@/hooks/useFeedStart';
import { usePictureLinkRenewal } from '@/hooks/usePictureLinkRenewal';
import { api, ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';

export { feedLayoutKeys };

// The saved layout, or null when the host never saved one.
export async function fetchFeedLayout(eventId: string): Promise<FeedLayoutDto | null> {
    try {
        return await api.get<FeedLayoutDto>(endpoints.events.feedLayout(eventId));
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
}

// The event's feed layout as the feed draws it. Off, loading or failed, it is the default layout,
// which is today's feed. given: a layout already in hand (the signed-out page's, from the public read), drawn
// instead of the member read, which then never runs.
// forEditing: with nothing saved, every section rather than what guests see (useFeedStart).
export function useFeedLayout(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'eventType' | 'modules' | 'createdAt'>,
    { enabled, given, forEditing = false }: { enabled: boolean; given?: FeedLayoutDto | null; forEditing?: boolean },
) {
    const query = useQuery({
        queryKey: feedLayoutKeys.detail(event.id),
        queryFn: () => fetchFeedLayout(event.id),
        enabled: enabled && given === undefined,
        ...usePictureLinkRenewal(),
    });
    // A disabled query still hands back cached data, so the flag decides here too.
    const saved = !enabled ? null : given !== undefined ? given : (query.data ?? null);
    const start = useFeedStart(event, { forEditing });
    const view = useMemo(() => readFeedLayout(saved, event.theme, start), [saved, event.theme, start]);
    // isLoaded: the saved layout (or its 404) is in. A later failed refetch keeps it loaded. Edit mode waits for it, so it never edits the stand-in.
    return {
        ...view,
        isLoading: enabled && given === undefined && query.isLoading,
        isLoaded: enabled && (given !== undefined || query.data !== undefined),
    };
}
