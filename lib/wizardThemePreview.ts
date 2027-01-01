import type { EventDetailResponseDto, EventSessionResponseDto, EventTypeConvention } from '@/lib/api/types';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { datetimeLocalValueToIso } from '@/lib/datetime';
import type { OfferedSections } from '@/lib/feedAddList';
import { defaultFeedLayout, type FeedLayoutView } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, starterSections } from '@/lib/feedStarterSections';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { SectionCopy } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { type InvitationThemePublicDto,readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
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
    // When it starts if not typed, as an ISO moment; the samples' date without one.
    sampleStartAt?: string;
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
    const start = datetimeLocalValueToIso(input.startAt) ?? input.sampleStartAt ?? THEME_FEED_SAMPLE_TIME;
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
            session(0, { title: input.labels.ceremony, startAt: start, locationName: placeName, locationAddress: placeAddress, isMain: true, isSecondary: false }),
            session(1, { title: input.labels.reception, startAt: receptionStart, locationName: sample.reception, locationAddress: sample.receptionAddress, isMain: false, isSecondary: true }),
        ],
        modules: base.modules.map((module) => ({ ...module, id: `${WIZARD_PREVIEW_EVENT_ID}-${module.moduleKey}`, eventId: WIZARD_PREVIEW_EVENT_ID })),
    };
}

// The theme as a new event's feed starts on it: its feed version, or what a theme switch builds on the starter layout.
export function wizardPreviewLayout(dto: InvitationThemePublicDto, start: InvitationDocument = defaultFeedLayout()): FeedLayoutView {
    const preview = readThemePreview(dto);
    // The same switch a new event's feed goes through, so the preview shows what the event will start with.
    const document = planFeedThemeSwitch(start, { ...preview, imageIds: themeImageIds(dto.assetUrls), feedDocument: readFeedVersion(dto) }, new Set());
    return { document, theme: preview.theme, media: preview.media, pageTone: preview.pageTone, slotTones: preview.slotTones, revision: 0, themeSlug: dto.slug };
}

export type ThemeOnSampleInput = {
    // The plan's modules: they decide the starting sections.
    moduleKeys: readonly string[];
    // The starting sections' headings, in the viewer's language.
    sectionCopy: SectionCopy;
    // The sections the event type has.
    offered?: OfferedSections;
    event: Omit<WizardPreviewInput, 'themeDocument'>;
};

// The theme on the preview's event, starting from the sections an event created now gets. Throws when the theme isn't in
// the format the feed draws.
export function themeOnSampleEvent(dto: InvitationThemePublicDto, input: ThemeOnSampleInput): { event: EventDetailResponseDto; layout: FeedLayoutView } {
    // Any moment from EVERY_SECTION_SINCE on gives the starter sections an event created now gets; a fixed one
    // keeps the layout the same on every render.
    const starter = planStarterEvent({ id: WIZARD_PREVIEW_EVENT_ID, eventType: input.event.eventType as EventTypeConvention, createdAt: EVERY_SECTION_SINCE }, input.moduleKeys, input.offered);
    const start = defaultFeedLayout({ sections: starterSections(starter, input.sectionCopy) });
    return {
        event: wizardPreviewEvent({ ...input.event, themeDocument: readThemePreview(dto).document }),
        layout: wizardPreviewLayout(dto, start),
    };
}
