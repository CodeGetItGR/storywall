'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedStarterPrompt } from '@/hooks/useFeedStarterPrompt';
import { useInvitationSections } from '@/hooks/useInvitationSections';
import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventResponseDto, EventTypeConvention, FeedLayoutSaveRequestDto, FeedLayoutSaveResponseDto } from '@/lib/api/types';
import { saveDraftFeedTheme } from '@/lib/draftFeedTheme';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';

export type DraftFeedThemeEvent = Pick<EventResponseDto, 'id' | 'eventType' | 'createdAt'>;

// The wizard's Save my date theme on a new draft's feed (KAN-345), as the event type's new feed starts.
export function useDraftFeedThemeSave(eventType: EventTypeConvention) {
    const queryClient = useQueryClient();
    const sectionCopy = useSectionCopy();
    const promptText = useFeedStarterPrompt(eventType);
    const offered = useInvitationSections(eventType);

    const save = useCallback(
        (event: DraftFeedThemeEvent, moduleKeys: readonly string[], slug: string) =>
            saveDraftFeedTheme({
                event,
                moduleKeys,
                slug,
                io: {
                    fetchLayout: fetchFeedLayout,
                    loadTheme: (themeSlug) =>
                        queryClient.fetchQuery({
                            queryKey: invitationThemeKeys.publicTheme(themeSlug),
                            queryFn: () => fetchInvitationTheme(themeSlug),
                        }),
                    save: async (request: FeedLayoutSaveRequestDto) => {
                        const saved = await api.put<FeedLayoutSaveResponseDto>(endpoints.events.feedLayout(event.id), request);
                        void queryClient.invalidateQueries({ queryKey: feedLayoutKeys.detail(event.id) });
                        return saved;
                    },
                    sectionCopy,
                    promptText,
                    offered,
                },
            }),
        [offered, promptText, queryClient, sectionCopy],
    );

    // A withdrawn theme leaves the list: it is read again for the Theme step.
    const refreshThemes = useCallback(() => void queryClient.invalidateQueries({ queryKey: invitationThemeKeys.catalogue() }), [queryClient]);

    return { save, refreshThemes };
}
