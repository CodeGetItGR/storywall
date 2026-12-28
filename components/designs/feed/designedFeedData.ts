import { http, HttpResponse } from 'msw';

import { storyEvent, storyModules, storyPage, storySession } from '@/.storybook/fixtures';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, FeedLayoutDto, WishbookEntryResponseDto } from '@/lib/api/types';
import { designTheme } from '@/lib/designs/designTheme';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { invitationDocumentSchema } from '@/lib/invitation/document';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { FeedModuleKey, InvitationSection } from '@/lib/invitation/sections';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';
import el from '@/messages/el.json';

// A baptism whose host picked the circus, for stories and tests: the trial page's family, as an event saves it.

export const CIRCUS_EVENT_ID = 'evt-circus';

// The words a new section starts with, as the app gives them.
const WORDS: Record<string, string> = el.SectionStart.text;

export function circusEvent(overrides: Partial<EventDetailResponseDto> = {}): EventDetailResponseDto {
    const { title, startAt, timezone, sessions, location } = PROOF_EVENT;
    return storyEvent({
        id: CIRCUS_EVENT_ID,
        eventType: 'BAPTISM',
        title,
        schedule: {
            ...storyEvent().schedule,
            startAt,
            endAt: '2027-05-10T02:00:00+03:00',
            timezone: timezone!,
            rsvpDeadline: '2027-04-20T20:00:00Z',
        },
        location: { name: location.name, address: null, mapsUrl: null },
        modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'wishlist']),
        sessions: sessions!.map((session) => storySession({ ...session, eventId: CIRCUS_EVENT_ID, rsvpEnabled: session.isSecondary })),
        ...overrides,
    });
}

// One saved section, with what the host has typed in it.
export function saved(type: NewSectionType, data: object = {}, more: Partial<InvitationSection> = {}): InvitationSection {
    let next = 0;
    const made = createSection(
        type,
        'BAPTISM',
        () => `${type}-${next++}`,
        (key) => WORDS[key] ?? '',
    );
    return { ...made, id: type, ...more, data: { ...made.data, ...data } } as InvitationSection;
}
export const savedModule = (module: FeedModuleKey): InvitationSection => feedModuleSection(module, () => module);

const [father, mother] = PROOF_EVENT.parents;
const photoRef = (id: string) => ({ source: 'media' as const, mediaId: id });

// Everything the circus has a look for, in the order of its own page.
export function circusSections(): InvitationSection[] {
    const parents = saved('parentsPhoto');
    if (parents.type === 'parentsPhoto') [parents.data.parentA.name, parents.data.parentB.name] = [father, mother];
    return [
        saved('invitation', { text: PROOF_EVENT.poem }),
        saved('countdown'),
        parents,
        saved('godparents', { godparents: PROOF_EVENT.godparents.map((name, index) => ({ id: `godparent-${index}`, name })) }),
        savedModule('schedule'),
        saved('locations'),
        saved('game'),
        saved('gallery', { images: PROOF_EVENT.photos.map(({ id }) => photoRef(id)) }),
        savedModule('wishbook'),
        savedModule('wishlist'),
    ];
}

// Checked here: a layout that can't be read would quietly be drawn as an empty one.
export function circusLayout(sections: InvitationSection[] = circusSections(), pack: unknown = keptDesign.pack): FeedLayoutDto {
    return {
        themeSlug: 'to-tsirko',
        revision: 1,
        document: invitationDocumentSchema.parse({ ...defaultFeedLayout({ sections }), themeId: 'design-circus' }),
        design: designTheme(keptDesign.pack!),
        pack,
        imageUrls: { ...keptDesign.urls, ...Object.fromEntries(PROOF_EVENT.photos.map(({ id, url }) => [id, url])) },
        updatedAt: '2026-12-28T10:00:00Z',
    };
}

// The circus as a host's list of themes has it, and as it answers when it is picked.
export const circusCard: InvitationThemeCardDto = {
    slug: 'to-tsirko',
    name: 'Το τσίρκο',
    eventType: 'BAPTISM',
    cardColor: '#bfe4f1',
    cardThumbUrl: null,
    kind: 'PACK',
    titleFont: 'Playpen Sans',
    titleColor: '#c43a2c',
};
export const circusTheme: InvitationThemePublicDto = {
    slug: circusCard.slug,
    name: circusCard.name,
    eventType: 'BAPTISM',
    design: { ...designTheme(keptDesign.pack!), fonts: keptDesign.pack!.fonts },
    document: { ...defaultFeedLayout(), themeId: 'design-circus', sections: [] },
    assetUrls: keptDesign.urls,
    pack: keptDesign.pack,
};

export const circusGift: EventGiftAccountResponseDto = {
    id: 'gift',
    eventId: CIRCUS_EVENT_ID,
    accountHolder: PROOF_EVENT.gift.holder,
    bankName: PROOF_EVENT.gift.bank,
    iban: PROOF_EVENT.gift.iban,
    note: null,
    updatedAt: '2026-06-13T10:00:00Z',
};

export const circusWishes: WishbookEntryResponseDto[] = PROOF_EVENT.wishes.map(({ id, guestName, message }) => ({
    id,
    eventId: CIRCUS_EVENT_ID,
    authorMemberId: null,
    guestName: guestName ?? '',
    message,
    audio: null,
    createdAt: '2026-06-13T10:00:00Z',
    canDelete: false,
    highlighted: null,
}));

// What the page asks the server for. A guest reads only their own wishes.
export function circusHandlers({
    wishes = circusWishes,
    gift = circusGift,
}: { wishes?: WishbookEntryResponseDto[]; gift?: EventGiftAccountResponseDto | null } = {}) {
    return [
        http.get('*/api/events/:eventId/wishbook', () => HttpResponse.json(storyPage(wishes))),
        http.get('*/api/events/:eventId/wishbook/count', () => HttpResponse.json(wishes.length)),
        http.get('*/api/events/:eventId/wishbook/mine', () => HttpResponse.json(storyPage(wishes.slice(0, 1)))),
        http.get('*/api/events/:eventId/gift-account', () => (gift ? HttpResponse.json(gift) : new HttpResponse(null, { status: 404 }))),
        http.get('*/api/design-pictures/:slug/:pictureId', ({ params }) => fetch(keptDesign.urls[String(params.pictureId)])),
    ];
}
