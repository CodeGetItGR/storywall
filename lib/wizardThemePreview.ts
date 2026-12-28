import type { EventDetailResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import { datetimeLocalValueToIso } from '@/lib/datetime';
import { defaultFeedLayout, type FeedLayoutView } from '@/lib/feedLayout';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';
import { THEME_FEED_SAMPLE_TIME, THEME_FEED_SAMPLE_TIME_ZONE, themeFeedEvent, themeFeedSamplesTitle, themeFeedTitle } from '@/lib/themeFeed';

// The wizard's theme preview (KAN-345): never stored, never sent; its id names no event, so nothing is fetched for it.
export const WIZARD_PREVIEW_EVENT_ID = 'wizard-theme-preview';
const RECEPTION_AFTER_MS = 3 * 60 * 60 * 1000;

export type WizardPreviewInput = {
    eventType: string;
    title: string;
    // The wizard's datetime-local value and time zone; empty when not typed.
    startAt: string;
    timezone: string;
    locationName: string;
    locationAddress: string;
    // The ceremony's and the reception's session titles, in the host's language.
    labels: { ceremony: string; reception: string };
    // The theme's own invitation, for its names when the host typed no title; null to use the samples'.
    themeDocument: InvitationDocument | null;
};

function session(
    order: number,
    fields: Pick<EventSessionResponseDto, 'title' | 'startAt' | 'locationName' | 'locationAddress'> & { isMain: boolean; isSecondary: boolean },
): EventSessionResponseDto {
    return {
        id: `${WIZARD_PREVIEW_EVENT_ID}-session-${order}`,
        eventId: WIZARD_PREVIEW_EVENT_ID,
        description: null,
        endAt: null,
        mapsUrl: null,
        displayOrder: order,
        rsvpEnabled: false,
        createdAt: THEME_FEED_SAMPLE_TIME,
        deletedAt: null,
        ...fields,
    };
}

// The sample event the preview draws: the host's title, start and place where typed, the samples' otherwise, and a
// ceremony and a reception so Places shows both of the theme's place pictures.
export function wizardPreviewEvent(input: WizardPreviewInput): EventDetailResponseDto {
    const typedTitle = input.title.trim();
    const title = typedTitle || (input.themeDocument ? themeFeedTitle(input.eventType, input.themeDocument) : themeFeedSamplesTitle(input.eventType));
    const base = themeFeedEvent(input.eventType, title);
    const start = datetimeLocalValueToIso(input.startAt) ?? THEME_FEED_SAMPLE_TIME;
    const timezone = input.timezone || THEME_FEED_SAMPLE_TIME_ZONE;
    const sample = SAMPLE_SECTIONS.locations.data;
    const placeName = input.locationName.trim() || sample.ceremony;
    const placeAddress = input.locationAddress.trim() || sample.ceremonyAddress;
    const receptionStart = new Date(Date.parse(start) + RECEPTION_AFTER_MS).toISOString();
    return {
        ...base,
        id: WIZARD_PREVIEW_EVENT_ID,
        schedule: { ...base.schedule, startAt: start, timezone },
        location: { name: placeName, address: placeAddress, mapsUrl: null },
        sessions: [
            session(0, {
                title: input.labels.ceremony,
                startAt: start,
                locationName: placeName,
                locationAddress: placeAddress,
                isMain: true,
                isSecondary: false,
            }),
            session(1, {
                title: input.labels.reception,
                startAt: receptionStart,
                locationName: sample.reception,
                locationAddress: sample.receptionAddress,
                isMain: false,
                isSecondary: true,
            }),
        ],
        modules: base.modules.map((module) => ({
            ...module,
            id: `${WIZARD_PREVIEW_EVENT_ID}-${module.moduleKey}`,
            eventId: WIZARD_PREVIEW_EVENT_ID,
        })),
    };
}

// The theme as a new event's feed starts on it: its feed version, or what a theme switch builds on the starter layout.
export function wizardPreviewLayout(dto: InvitationThemePublicDto, start: InvitationDocument = defaultFeedLayout()): FeedLayoutView {
    const preview = readThemePreview(dto);
    // The same switch a new event's feed goes through, so the preview shows what the event will start with.
    const document = planFeedThemeSwitch(
        start,
        { ...preview, imageIds: themeImageIds(dto.assetUrls), feedDocument: readFeedVersion(dto) },
        new Set(),
    );
    return {
        document,
        theme: preview.theme,
        media: preview.media,
        pageTone: preview.pageTone,
        slotTones: preview.slotTones,
        revision: 0,
        themeSlug: dto.slug,
        design: null,
    };
}
