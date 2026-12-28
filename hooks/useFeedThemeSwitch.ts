'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { hasThemeDesign } from '@/lib/feedThemeLook';
import { type FeedLayoutState, type FeedThemeSwitchDeps, saveFeedLayoutSwitch } from '@/lib/feedThemeSwitch';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';

// Moves the feed layout onto a Save my date theme (a slug) or back to the wall theme (null), and saves
// it. A save another tab made first is read and the switch made again on top of it, once. Any other
// refusal is shown, the previous layout stays and is read again. Resolves to whether it saved.
export function useFeedThemeSwitch(
    event: Pick<EventDetailResponseDto, 'id' | 'eventType' | 'theme' | 'modules' | 'createdAt'>,
    current: FeedLayoutState,
) {
    const queryClient = useQueryClient();
    const save = useFeedLayoutSave(event.id);
    const start = useFeedStart(event);
    // Set synchronously: two clicks in one tick both see isSaving false.
    const inFlight = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [error, setError] = useState<unknown>(null);

    const loadTheme = useCallback(
        (slug: string) => queryClient.fetchQuery({ queryKey: invitationThemeKeys.publicTheme(slug), queryFn: () => fetchInvitationTheme(slug) }),
        [queryClient],
    );

    const freshLayout = useCallback(async (): Promise<FeedLayoutState> => {
        const dto = await queryClient.fetchQuery({
            queryKey: feedLayoutKeys.detail(event.id),
            queryFn: () => fetchFeedLayout(event.id),
            staleTime: 0,
        });
        return readFeedLayout(dto, event.theme, start);
    }, [event.id, event.theme, start, queryClient]);

    const deps = useMemo<FeedThemeSwitchDeps>(
        () => ({ loadTheme, save: save.mutateAsync, freshLayout, wall: wallThemeDesign(event.theme), eventType: event.eventType }),
        [loadTheme, save.mutateAsync, freshLayout, event.theme, event.eventType],
    );

    const switchTo = useCallback(
        async (slug: string | null): Promise<boolean> => {
            if (inFlight.current) return false;
            // The theme it is on is picked again only where it was saved before the finished look.
            if (slug === current.themeSlug && (slug === null || current.design || hasThemeDesign(current.document))) return true;
            inFlight.current = true;
            setIsSaving(true);
            setIsSaved(false);
            setError(null);
            try {
                await saveFeedLayoutSwitch(current, slug, deps);
                setIsSaved(true);
                return true;
            } catch (switchError) {
                setError(switchError);
                void queryClient.invalidateQueries({ queryKey: feedLayoutKeys.detail(event.id) });
                return false;
            } finally {
                inFlight.current = false;
                setIsSaving(false);
            }
        },
        [current, deps, event.id, queryClient],
    );

    return { switchTo, isSaving, isSaved, error };
}
