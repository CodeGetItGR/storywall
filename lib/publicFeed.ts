import type { EventDetailResponseDto, EventModuleResponseDto, FeedLayoutDto, PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import type { LockedSection } from '@/lib/feedMembersOnly';
import { feedModuleToolHref } from '@/lib/feedModuleBlocks';
import { isNewEvent } from '@/lib/feedStarterSections';
import type { FeedModuleKey } from '@/lib/invitation/sections';
import { routes } from '@/lib/routes';

export const publicFeedKeys = {
    view: (token: string) => ['public-feed', token] as const,
};

// The public read carries no ids. The page's own stand-in for the event's id: what the pieces it shares with the
// member feed key their local state by (the page theme, Add to calendar). Never sent anywhere.
export function publicFeedEventId(token: string): string {
    return `public-${token}`;
}

function availableModules(keys: readonly string[], eventId: string): EventModuleResponseDto[] {
    return keys.map((moduleKey) => ({ id: moduleKey, eventId, moduleKey, isEnabled: true, configuration: null, createdAt: '', isAvailable: true }));
}

// The event as the member feed's blocks read it, from what the public read and the join link's lookup give a guest
// with no account. Only the fields those blocks use are filled; the rest stay empty (no hosts, members or counts).
export function publicFeedEvent(feed: PublicFeedDto, resolution: QrLinkResolutionDto | null | undefined, token: string): EventDetailResponseDto {
    const id = publicFeedEventId(token);
    const data = feed.event;
    const main = data.sessions?.find((session) => session.isMain) ?? null;
    const coverUrl = (data.cover && feed.imageUrls[data.cover.mediaId]) || resolution?.coverMedia?.mediaUrl || null;
    const modules = availableModules([...(feed.modules ?? []), ...(feed.rsvpOpen ? ['rsvp'] : []), ...(data.sessions ? ['schedule'] : [])], id);

    return {
        id,
        title: data.title || resolution?.eventTitle || '',
        subtitle: resolution?.eventSubtitle ?? null,
        description: feed.description,
        eventType: data.eventType as EventDetailResponseDto['eventType'],
        uploadFrame: resolution?.uploadFrame,
        visibility: 'PRIVATE',
        schedule: {
            startAt: data.startAt,
            endAt: feed.endAt,
            coverageEndsAt: null,
            projectedCoverage: null,
            timezone: data.timezone,
            rsvpDeadline: data.rsvp?.deadline ?? null,
        },
        location: {
            name: data.location.name ?? main?.locationName ?? null,
            address: data.location.address ?? main?.locationAddress ?? null,
            mapsUrl: data.location.mapsUrl ?? main?.mapsUrl ?? null,
        },
        coverMedia: coverUrl
            ? {
                  id: data.cover?.mediaId ?? 'cover',
                  eventId: id,
                  uploaderMemberId: null,
                  anonymousUploaderName: null,
                  storageKey: '',
                  mediaUrl: coverUrl,
                  status: 'READY',
                  thumbnailUrl: null,
                  originalFilename: '',
                  mimeType: 'image/jpeg',
                  mediaType: 'IMAGE',
                  fileSize: 0,
                  width: data.cover?.width ?? null,
                  height: data.cover?.height ?? null,
                  durationSeconds: null,
                  metadata: {},
                  createdAt: '',
                  deletedAt: null,
              }
            : null,
        brandingSettings: {},
        theme: feed.wallTheme,
        hosts: [],
        modules,
        sessions:
            data.sessions?.map((session) => ({
                id: session.id,
                eventId: id,
                title: session.title,
                description: session.description,
                startAt: session.startAt,
                endAt: null,
                locationName: session.locationName,
                mapsUrl: session.mapsUrl,
                locationAddress: session.locationAddress ?? null,
                displayOrder: session.displayOrder,
                isMain: session.isMain,
                isSecondary: session.isSecondary,
                rsvpEnabled: Boolean(data.rsvp?.sessions?.some((rsvp) => rsvp.id === session.id)),
                createdAt: '',
                deletedAt: null,
            })) ?? null,
        rsvpSummary: null,
        // The ready invitation, on new events only: an older one draws as it always did.
        createdAt: isNewEvent(feed.createdAt) ? (feed.createdAt ?? '') : '',
        updatedAt: '',
        deletedAt: null,
        deletionScheduledFor: null,
        status: 'ACTIVE',
        suspended: false,
        suspension: null,
        partnerBranding: null,
        partnerBrandingPrompt: null,
    };
}

// The saved layout with the cover's URL beside its own images, so the cover draws from the layout's media too.
export function publicFeedLayout(feed: PublicFeedDto): FeedLayoutDto | null {
    if (!feed.layout) return null;
    return { ...feed.layout, imageUrls: { ...feed.imageUrls, ...feed.layout.imageUrls } };
}

// Where the locks lead: today's invite page, which signs a guest up or in and joins them (owner 2026-12-01). next: a
// page of the event to land on after joining (a module block's tool); the invite page follows it only inside the event.
export function publicJoinHref(inviteToken: string, next?: string | null): string {
    return routes.inviteToken(inviteToken, { next });
}

// A module block's Open for a guest with no account: join, then the tool (plan 7c Open question 6).
export function publicModuleHref(inviteToken: string, eventId: string | null, module: FeedModuleKey): string {
    return publicJoinHref(inviteToken, eventId ? feedModuleToolHref(eventId, module) : null);
}

// Each lock goes after the drawn block that stood before it in the saved order (null: before the first one). A lock
// whose earlier blocks don't draw moves up to the last one that does.
export function placeLocks(order: readonly string[], drawn: readonly string[], locked: readonly LockedSection[]): Map<string | null, LockedSection[]> {
    const shown = new Set(drawn);
    const places = new Map<string | null, LockedSection[]>();
    for (const lock of [...locked].sort((a, b) => a.at - b.at)) {
        let after: string | null = null;
        for (let index = Math.min(lock.at, order.length) - 1; index >= 0; index--) {
            if (shown.has(order[index])) {
                after = order[index];
                break;
            }
        }
        places.set(after, [...(places.get(after) ?? []), lock]);
    }
    return places;
}
