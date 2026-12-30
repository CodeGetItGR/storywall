import { cache } from 'react';

import { serverPublicCachedGet, serverPublicCachedGetOrNull } from '@/lib/api/serverFetch';
import type { EventTypeConvention } from '@/lib/api/types';
import {
    CATALOGUE_EVENT_TYPES,
    type HostThemeEventType,
    hostThemeListTypes,
    type InvitationThemeCardDto,
    type InvitationThemePage,
    invitationThemesEndpoint,
    mergeCatalogue,
    readThemePage,
} from '@/lib/invitation/themeCatalogue';
import { invitationThemeEndpoint, type InvitationThemePublicDto, previewThemeSlug } from '@/lib/invitation/themePreview';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';

// The same for every visitor, so cached: uncached, every view would spend this server's one rate-limit
// budget at the backend. The images' links are signed (`signedLinks`).
export const THEME_CATALOGUE_REVALIDATE_SECONDS = 300;

// Server-only: every active theme the catalogue lists. Throws when the backend fails.
export function fetchThemeCatalogue(): Promise<InvitationThemeCardDto[]> {
    return fetchThemeLists(CATALOGUE_EVENT_TYPES);
}

// Server-only: the active themes a host of this event type picks from. Throws when the backend fails.
export function fetchHostThemes(eventType: HostThemeEventType): Promise<InvitationThemeCardDto[]> {
    return fetchThemeLists(hostThemeListTypes(eventType));
}

// Server-only: every active theme of every event type, for the landing pages' showcase. A list the backend can't give is
// left out: the page never breaks over it.
export async function fetchShowcaseThemes(): Promise<InvitationThemeCardDto[]> {
    return mergeCatalogue(await Promise.all(SHOWCASE_EVENT_TYPES.map((eventType) => fetchThemeList(eventType).catch(() => []))));
}

async function fetchThemeLists(eventTypes: readonly HostThemeEventType[]): Promise<InvitationThemeCardDto[]> {
    return mergeCatalogue(await Promise.all(eventTypes.map(fetchThemeList)));
}

function fetchThemeList(eventType: EventTypeConvention): Promise<InvitationThemeCardDto[]> {
    return serverPublicCachedGet<InvitationThemeCardDto[]>(invitationThemesEndpoint(eventType), THEME_CATALOGUE_REVALIDATE_SECONDS, {
        signedLinks: true,
    });
}

// Server-only: an active theme, or null when no active theme has this slug. Throws when the backend fails.
export async function fetchPublicTheme(slug: string): Promise<InvitationThemePublicDto | null> {
    if (!previewThemeSlug({ theme: slug })) return null;
    return serverPublicCachedGetOrNull<InvitationThemePublicDto>(invitationThemeEndpoint(slug), THEME_CATALOGUE_REVALIDATE_SECONDS, {
        signedLinks: true,
    });
}

// Server-only: an active theme's page, or null as above. Cached per request too, so the page and its metadata make one
// call.
export const fetchThemePage = cache(async (slug: string): Promise<InvitationThemePage | null> => {
    const dto = await fetchPublicTheme(slug);
    return dto && readThemePage(dto);
});
