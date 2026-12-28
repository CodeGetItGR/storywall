import { designThemeLook } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import { hasReceptionPlaces, type InvitationEventData, resolveEventDates, type SampleSections } from '@/lib/invitation/eventLinks';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import { isEmptyForGuests } from '@/lib/invitation/gallery';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { mapsUrl } from '@/lib/invitation/mapLinks';
import { createSection, inDateLanguage, type NewSectionType, NO_COPY, type SectionCopy } from '@/lib/invitation/newSection';
import { buildRenderContext, type MediaResolver, type RenderContext } from '@/lib/invitation/render';
import type { SectionHinter } from '@/lib/invitation/sectionHints';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { type InvitationFontDto, uploadedFontFaceCss } from '@/lib/invitation/uploadedFonts';

// placeholder: a gallery with no photos to draw, shown as empty tiles instead. ctx: the card's own render context, when
// it draws differently from the others (Places, KAN-330).
export type FeedSectionPreview = { type: NewSectionType; section: InvitationSection; placeholder: boolean; ctx?: RenderContext };

type EventDetails = NonNullable<RenderContext['eventDetails']>;

const PLACE_FIELDS = [
    ['ceremony', 'ceremonyAddress', 'ceremonyMap'],
    ['welcome', 'welcomeAddress', 'welcomeMap'],
    ['reception', 'receptionAddress', 'receptionMap'],
] as const;

// The places a Places card shows, drawn as the feed draws them (KAN-330): the event's own, else the section's sample
// places, else the hints of its empty fields, so the card is never blank. A sample place shows the theme's picture
// for its field on weddings and baptisms, as the event's own would.
export function previewPlaces(
    section: InvitationSection,
    details: EventDetails | undefined,
    hint: SectionHinter | undefined,
    eventType?: string,
): EventPlace[] {
    if (details && details.places.length > 0) return [...details.places];
    if (section.type !== 'locations') return [];
    const data = section.data;
    const places: EventPlace[] = [];
    for (const [nameField, addressField, mapField] of PLACE_FIELDS) {
        if (nameField === 'welcome' && !data.welcomeEnabled) continue;
        const name = data[nameField]?.trim() || hint?.(section, nameField) || '';
        const address = data[addressField]?.trim() || hint?.(section, addressField) || '';
        if (!name && !address) continue;
        const art = eventType && hasReceptionPlaces(eventType) ? nameField : undefined;
        places.push({
            key: nameField,
            sessions: [],
            name,
            address,
            mapUrl: data[mapField]?.trim() || mapsUrl(name, address),
            source: 'settings',
            art,
        });
    }
    return places;
}

// A Places card's context: the feed draws Places from the event, never from the section's own fields.
function placesContext(
    ctx: RenderContext,
    section: InvitationSection,
    details: EventDetails | undefined,
    eventType: string | undefined,
): RenderContext {
    return { ...ctx, eventDetails: { iso: details?.iso ?? null, places: previewPlaces(section, details, ctx.hint, eventType) } };
}

// A card drawn with the event's values, as the feed draws that section (KAN-330): Date shows the event's date, Countdown
// counts to it, Places lists its places. Without the event's date, Date and Countdown keep their sample.
export function withEventPreview(
    item: FeedSectionPreview,
    document: InvitationDocument,
    ctx: RenderContext,
    event: { details?: EventDetails; data?: InvitationEventData; eventType?: string },
): FeedSectionPreview {
    const { section } = item;
    if (section.type === 'locations') return { ...item, ctx: placesContext(ctx, section, event.details, event.eventType ?? event.data?.eventType) };
    if (section.type === 'countdown' && event.details?.iso) return { ...item, ctx: { ...ctx, eventIso: event.details.iso } };
    if (section.type === 'date' && event.data?.startAt)
        return { ...item, section: resolveEventDates({ ...document, sections: [section] }, event.data).sections[0] };
    return item;
}
export type FeedSectionPreviews = { items: FeedSectionPreview[]; ctx: RenderContext; lang: string; fontFaces: string };

// A section drawn as a still picture: no background effect, no transition art, no looping photo frames.
export function stillSection(section: InvitationSection): InvitationSection {
    const still = { ...section, style: { ...section.style, effect: undefined, transition: undefined } };
    if (!('elements' in still) || !Array.isArray(still.elements)) return still as InvitationSection;
    const elements = still.elements.map((element) => (element.kind === 'photoFrame' ? { ...element, animation: 'none' } : element));
    return { ...still, elements } as InvitationSection;
}

// One Add section card's picture: the theme's own sample of that type (its look and sample content), else a
// new section, still. A date reads in the language the added one will have.
export function feedSectionPreview(
    type: NewSectionType,
    samples: SampleSections | null,
    eventType: string,
    text: SectionCopy = NO_COPY,
): InvitationSection {
    const sample = samples ? [...samples.values()].find((section) => section.type === type) : undefined;
    const section = sample ?? createSection(type, eventType, undefined, text);
    return stillSection(inDateLanguage({ ...section, id: `preview-${type}`, visible: true } as InvitationSection, text.dateLanguage));
}

// A gallery with no photos draws nothing (as guests see it), so its card shows empty tiles instead.
export function feedPreviewNeedsPlaceholder(section: InvitationSection, ctx: RenderContext): boolean {
    return section.type === 'gallery' && isEmptyForGuests(section, ctx);
}

type FeedSectionPreviewsInput = {
    types: NewSectionType[];
    document: InvitationDocument;
    theme: ThemeDesign;
    media: MediaResolver;
    eventType: string;
    samples: { sections: SampleSections; imageUrls: Readonly<Record<string, string>> } | null;
    fonts: InvitationFontDto[];
    locale: string;
    // A new section's headings, and the hints in its empty fields (KAN-294): the cards are the host's.
    text?: SectionCopy;
    hint?: SectionHinter;
    // The event's date and places, and the event itself for its Date, as the feed draws them.
    eventDetails?: EventDetails;
    eventData?: InvitationEventData;
    // The one colour the page has behind a design made of files (KAN-363).
    pageColor?: string;
};

// Every Add section card's picture, drawn in the given theme with no text animation, and the uploaded fonts
// the pictures name (the layout's, the theme's and the samples' own).
export function buildFeedSectionPreviews({
    types,
    document,
    theme,
    media,
    eventType,
    samples,
    fonts,
    locale,
    text,
    hint,
    eventDetails,
    eventData,
    pageColor,
}: FeedSectionPreviewsInput): FeedSectionPreviews {
    const sampleMedia: MediaResolver = (mediaId) => samples?.imageUrls[mediaId] ?? media(mediaId);
    const ctx: RenderContext = {
        ...buildRenderContext(document, { ...theme, textAnimation: 'none' }, sampleMedia),
        labels: INVITATION_LABELS[locale === 'en' ? 'en' : 'el'],
        hint,
        ...(pageColor && { backgroundColor: pageColor, ...designThemeLook(pageColor) }),
    };
    const items = types.map((type) => {
        const section = feedSectionPreview(type, samples?.sections ?? null, eventType, text);
        return withEventPreview({ type, section, placeholder: feedPreviewNeedsPlaceholder(section, ctx) }, document, ctx, {
            details: eventDetails,
            data: eventData,
            eventType,
        });
    });
    const fontFaces = uploadedFontFaceCss(fonts, [document, theme, items.map((item) => item.section)]);
    return { items, ctx, lang: locale, fontFaces };
}
