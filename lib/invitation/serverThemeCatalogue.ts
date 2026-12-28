import { cache } from 'react';

import { serverPublicCachedGet, serverPublicCachedGetOrNull } from '@/lib/api/serverFetch';
import {
    CATALOGUE_EVENT_TYPES,
    type HostThemeEventType,
    type InvitationThemeCardDto,
    type InvitationThemePage,
    invitationThemesEndpoint,
    mergeCatalogue,
    readThemePage,
} from '@/lib/invitation/themeCatalogue';
import { invitationThemeEndpoint, type InvitationThemePublicDto, previewThemeSlug } from '@/lib/invitation/themePreview';

// The same for every visitor, so cached: uncached, every view would spend this server's one rate-limit
// budget at the backend. Five minutes stays well inside the image URLs' lifetime.
export const THEME_CATALOGUE_REVALIDATE_SECONDS = 300;

// Server-only: every active theme the catalogue lists. Throws when the backend fails.
export function fetchThemeCatalogue(): Promise<InvitationThemeCardDto[]> {
    return fetchThemeLists(CATALOGUE_EVENT_TYPES);
}

// Server-only: the active themes a host of this event type can dress the feed in, designs made of files included. Throws
// when the backend fails.
export function fetchFeedThemes(eventType: HostThemeEventType): Promise<InvitationThemeCardDto[]> {
    return fetchThemeLists([eventType], { designs: true });
}

async function fetchThemeLists(eventTypes: readonly HostThemeEventType[], options?: { designs: boolean }): Promise<InvitationThemeCardDto[]> {
    const lists = await Promise.all(
        eventTypes.map((eventType) =>
            serverPublicCachedGet<InvitationThemeCardDto[]>(invitationThemesEndpoint(eventType, options), THEME_CATALOGUE_REVALIDATE_SECONDS),
        ),
    );
    return mergeCatalogue(lists);
}

// Server-only: an active theme's page, or null when no active theme has this slug. Cached per request too,
// so the page and its metadata make one call. Throws when the backend fails.
export const fetchThemePage = cache(async (slug: string): Promise<InvitationThemePage | null> => {
    if (!previewThemeSlug({ theme: slug })) return null;
    const dto = await serverPublicCachedGetOrNull<InvitationThemePublicDto>(invitationThemeEndpoint(slug), THEME_CATALOGUE_REVALIDATE_SECONDS);
    return dto && readThemePage(dto);
});
