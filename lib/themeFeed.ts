import { type AdminInvitationThemeDto,adminThemePreview } from '@/lib/adminInvitationThemes';
import type { EventDetailResponseDto, EventTypeConvention } from '@/lib/api/types';
import { defaultFeedLayout, type FeedLayoutView } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { readFeedVersion } from '@/lib/invitation/themePreview';

// An admin's Save my date theme on a sample feed, edited with the hosts' tools (KAN-280).

// The sample feed's event: never stored, never sent. Its id names no event, so nothing is fetched for it.
export const THEME_FEED_EVENT_ID = 'theme-feed-sample';
export const THEME_FEED_SAMPLE_TIME = '2026-07-12T15:00:00Z';
export const THEME_FEED_SAMPLE_TIME_ZONE = 'Europe/Athens';
const SAMPLE_START_AHEAD_MS = 30 * 24 * 60 * 60 * 1000;

// The sample's day and hour in the first year where it is at least a month away: a countdown to it is always running.
export function nextSampleStart(now: Date = new Date()): string {
    const start = new Date(THEME_FEED_SAMPLE_TIME);
    start.setUTCFullYear(now.getUTCFullYear());
    if (start.getTime() - now.getTime() < SAMPLE_START_AHEAD_MS) start.setUTCFullYear(now.getUTCFullYear() + 1);
    return start.toISOString();
}

export type ThemeFeed = {
    // The stored theme's revision: the next save names it.
    revision: number;
    event: EventDetailResponseDto;
    layout: FeedLayoutView;
};

// The names the theme's own top shows (its one or two title texts), else the samples' couple for a wedding and the
// samples' child for the other types. Existing sample content only: the admin page adds no wording of its own.
export function themeFeedTitle(eventType: string, themeDocument: InvitationDocument): string {
    const top = themeDocument.sections.find((section) => section.type === 'top');
    const names = (top?.elements ?? []).flatMap((element) => (element.kind === 'text' && element.role === 'title' && element.text.trim() ? [element.text.trim()] : []));
    if (names.length === 1 || names.length === 2) return names.join(' & ');
    return themeFeedSamplesTitle(eventType);
}

// The samples' couple for a wedding and the samples' child for the other types.
export function themeFeedSamplesTitle(eventType: string): string {
    const { partnerAName, partnerBName } = SAMPLE_SECTIONS.coupleNames.data;
    return eventType === 'WEDDING' ? `${partnerAName} & ${partnerBName}` : SAMPLE_SECTIONS.baby.data.babyName;
}

// The event the sample feed draws: the theme's event type, the sample date and place, Save my date on and nothing else.
export function themeFeedEvent(eventType: string, title: string): EventDetailResponseDto {
    const { ceremony, ceremonyAddress } = SAMPLE_SECTIONS.locations.data;
    return {
        id: THEME_FEED_EVENT_ID,
        title,
        subtitle: null,
        description: null,
        eventType: eventType as EventTypeConvention,
        visibility: 'PRIVATE',
        schedule: { startAt: THEME_FEED_SAMPLE_TIME, endAt: null, coverageEndsAt: null, projectedCoverage: null, timezone: THEME_FEED_SAMPLE_TIME_ZONE, rsvpDeadline: null },
        location: { name: ceremony, address: ceremonyAddress, mapsUrl: null },
        coverMedia: null,
        brandingSettings: {},
        theme: null,
        hosts: [],
        modules: [
            {
                id: `${THEME_FEED_EVENT_ID}-save_my_date`,
                eventId: THEME_FEED_EVENT_ID,
                moduleKey: 'save_my_date',
                isEnabled: true,
                configuration: null,
                createdAt: THEME_FEED_SAMPLE_TIME,
                isAvailable: true,
            },
        ],
        sessions: null,
        rsvpSummary: null,
        // A new event: the theme is drawn as the hosts of events made from now on get it.
        createdAt: EVERY_SECTION_SINCE,
        updatedAt: THEME_FEED_SAMPLE_TIME,
        deletedAt: null,
        deletionScheduledFor: null,
        status: 'ACTIVE',
        suspended: false,
        suspension: null,
        partnerBranding: null,
        partnerBrandingPrompt: null,
    };
}

// The theme as the feed editor opens it: its feed version, or without one what a host whose feed is `start` gets from
// picking the theme today. Throws when the theme isn't in the format the feed draws.
export function readThemeFeed(dto: AdminInvitationThemeDto, start: InvitationDocument = defaultFeedLayout()): ThemeFeed {
    const preview = adminThemePreview(dto);
    const imageIds = new Set(dto.assets.map((asset) => asset.assetId));
    const feedVersion = readFeedVersion(dto);
    const document = feedVersion ?? planFeedThemeSwitch(start, { ...preview, imageIds }, new Set());
    return {
        revision: dto.revision,
        event: themeFeedEvent(dto.eventType, themeFeedTitle(dto.eventType, preview.document)),
        layout: { document, theme: preview.theme, media: preview.media, pageTone: preview.pageTone, slotTones: preview.slotTones, revision: dto.revision, themeSlug: dto.slug },
    };
}
