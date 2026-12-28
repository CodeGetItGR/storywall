'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import {
    CATALOGUE_EVENT_TYPES,
    hasHostThemes,
    type HostThemeEventType,
    hostThemeListTypes,
    type InvitationThemeCardDto,
    invitationThemeKeys,
    invitationThemesEndpoint,
    mergeCatalogue,
} from '@/lib/invitation/themeCatalogue';

async function fetchLists(eventTypes: readonly HostThemeEventType[], options?: { designs: boolean }): Promise<InvitationThemeCardDto[]> {
    const lists = await Promise.all(eventTypes.map((eventType) => api.get<InvitationThemeCardDto[]>(invitationThemesEndpoint(eventType, options))));
    return mergeCatalogue(lists);
}

// Every active theme the catalogue lists. A full page load finds them already in the cache (the page
// prefetches them on the server).
// `enabled: false` waits until the list is needed (the editor's theme switch).
export function useInvitationThemeCatalogue({ enabled = true }: { enabled?: boolean } = {}) {
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: invitationThemeKeys.catalogue(),
        queryFn: () => fetchLists(CATALOGUE_EVENT_TYPES),
        enabled,
    });
    return { themes: data ?? null, isPending, isError, retry: refetch };
}

// The active themes a host of this event type picks from. An event type without themes asks for nothing. designs: with the
// designs made of files (KAN-363), which only the feed can wear.
export function useHostThemes(eventType: string, { enabled, designs = false }: { enabled: boolean; designs?: boolean }) {
    const type = hasHostThemes(eventType) ? eventType : null;
    const listKey = designs ? invitationThemeKeys.feedThemes : invitationThemeKeys.hostThemes;
    const { data, isPending } = useQuery({
        queryKey: type ? listKey(type) : invitationThemeKeys.catalogue(),
        queryFn: () => (designs ? fetchLists(type ? [type] : [], { designs }) : fetchLists(type ? hostThemeListTypes(type) : [])),
        enabled: enabled && type !== null,
    });
    return { themes: type ? (data ?? null) : null, isPending: type !== null && isPending };
}
