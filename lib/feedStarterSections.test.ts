import { describe, expect, it } from 'vitest';

import type { EventModuleResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, feedFrame, readFeedLayout } from '@/lib/feedLayout';
import {
    EVERY_SECTION_SINCE,
    everySection,
    isReadyInvitation,
    readyPlace,
    STARTER_SECTIONS_SINCE,
    type StarterEvent,
    starterSections,
    starterSectionTypes,
} from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { invitationDocumentSchema } from '@/lib/invitation/document';

const on = (moduleKey: string) => ({ moduleKey, isAvailable: true }) as EventModuleResponseDto;
const NEW = '2026-12-01T10:00:00Z';
const event = (eventType: string, overrides: Partial<StarterEvent> = {}): StarterEvent =>
    ({ eventType, modules: [on('save_my_date')], createdAt: NEW, ...overrides }) as StarterEvent;

const BIRTHDAY = ['invitation', 'date', 'countdown', 'gallery', 'contact'];

describe('starterSectionTypes (KAN-295)', () => {
    it.each([
        ['WEDDING', ['invitation', 'date', 'countdown', 'locations', 'gallery', 'contact']],
        ['BAPTISM', ['baby', 'parentsPhoto', 'godparents', 'invitation', 'date', 'countdown', 'locations', 'gift', 'contact']],
        ['BIRTHDAY', BIRTHDAY],
        ['SOCIAL_EVENT', BIRTHDAY],
        ['PRIVATE_PARTY', BIRTHDAY],
        ['REUNION', BIRTHDAY],
        ['GENDER_REVEAL', BIRTHDAY],
        ['BABY_SHOWER', ['invitation', 'date', 'gift', 'gallery', 'contact']],
        ['GRADUATION', ['invitation', 'graduates', 'date', 'countdown', 'gallery', 'contact']],
    ])("gives a new %s event its type's sections in the owner's order", (type, expected) => {
        expect(starterSectionTypes(event(type))).toEqual(expected);
    });

    it('leaves Gift out when the gift list module covers it', () => {
        const modules = [on('save_my_date'), on('wishlist')];
        expect(starterSectionTypes(event('BAPTISM', { modules }))).not.toContain('gift');
        expect(starterSectionTypes(event('BABY_SHOWER', { modules }))).toEqual(['invitation', 'date', 'gallery', 'contact']);
    });

    it("leaves out what the type doesn't have, and adds nothing of its own to it", () => {
        expect(starterSectionTypes(event('WEDDING', { offered: ['invitation', 'date', 'gallery', 'faq', 'dressCode'] }))).toEqual([
            'invitation',
            'date',
            'gallery',
        ]);
    });

    it('gives nothing to an event created before the release', () => {
        expect(starterSectionTypes(event('WEDDING', { createdAt: '2026-11-29T23:59:59Z' }))).toEqual([]);
        expect(starterSectionTypes(event('WEDDING', { createdAt: STARTER_SECTIONS_SINCE }))).not.toEqual([]);
    });

    it('gives nothing to an event without Save my date, or with an unreadable creation date', () => {
        expect(starterSectionTypes(event('WEDDING', { modules: [] }))).toEqual([]);
        expect(
            starterSectionTypes(event('WEDDING', { modules: [{ moduleKey: 'save_my_date', isAvailable: false } as EventModuleResponseDto] })),
        ).toEqual([]);
        expect(starterSectionTypes(event('WEDDING', { createdAt: '' }))).toEqual([]);
    });
});

describe('isReadyInvitation', () => {
    it('is a Save my date event made since the finished look', () => {
        expect(isReadyInvitation(event('WEDDING', { createdAt: EVERY_SECTION_SINCE }))).toBe(true);
        expect(isReadyInvitation(event('WEDDING'))).toBe(false);
        expect(isReadyInvitation(event('WEDDING', { createdAt: EVERY_SECTION_SINCE, modules: [] }))).toBe(false);
        expect(isReadyInvitation(event('WEDDING', { createdAt: '' }))).toBe(false);
    });
});

describe('everySection', () => {
    const typesOf = (sections: ReturnType<typeof everySection>) =>
        sections.map((section) => (section.type === 'feedModule' ? section.data.module : section.type));

    it("holds the type's whole Add list without Photo and Blank, then the tools the event has", () => {
        const modules = [on('save_my_date'), on('rsvp'), on('vendors'), on('wishbook')];
        expect(typesOf(everySection(event('WEDDING', { modules }), sectionCopy('el')))).toEqual([
            'invitation',
            'coupleNames',
            'coupleProfiles',
            'weddingSponsors',
            'date',
            'countdown',
            'locations',
            'gallery',
            'ourStoryProposal',
            'dressCode',
            'faq',
            'accommodation',
            'gift',
            'coupleContact',
            'contact',
            'wishbook',
        ]);
    });

    it('leaves the Gift section to the gift list tool, and is empty without Save my date', () => {
        const modules = [on('save_my_date'), on('wishlist')];
        const types = typesOf(everySection(event('BAPTISM', { modules }), sectionCopy('el')));
        expect(types).not.toContain('gift');
        expect(types.at(-1)).toBe('wishlist');
        expect(everySection(event('WEDDING', { modules: [] }), sectionCopy('el'))).toEqual([]);
    });

    const fresh = (eventType: string, ...modules: string[]) =>
        event(eventType, { createdAt: EVERY_SECTION_SINCE, modules: ['save_my_date', ...modules].map(on) });

    it("gives a new wedding the original invitation's order, with RSVP and the tools inside it (owner, 2026-12-22)", () => {
        const wedding = fresh('WEDDING', 'rsvp', 'schedule', 'gallery', 'wishbook', 'playlist', 'vendors');
        expect(typesOf(everySection(wedding, sectionCopy('el')))).toEqual([
            'invitation',
            'date',
            'countdown',
            'locations',
            'coupleProfiles',
            'gallery',
            'weddingSponsors',
            'ourStoryProposal',
            'dressCode',
            'schedule',
            'feedRsvp',
            'accommodation',
            'faq',
            'gift',
            'wishbook',
            'coupleContact',
        ]);
    });

    it('keeps the order for the other types, each with its own sections', () => {
        expect(typesOf(everySection(fresh('BAPTISM', 'wishlist'), sectionCopy('el')))).toEqual([
            'invitation', 'baby', 'date', 'countdown', 'locations', 'parentsPhoto', 'godparents', 'gallery', 'feedRsvp', 'accommodation', 'faq', 'wishlist', 'contact',
        ]);
        expect(typesOf(everySection(fresh('GRADUATION'), sectionCopy('el')))).toEqual([
            'invitation', 'graduates', 'date', 'countdown', 'locations', 'gallery', 'feedRsvp', 'accommodation', 'faq', 'contact',
        ]);
    });

    it('starts the dress code with no colours on a new event only', () => {
        const colors = (sections: ReturnType<typeof everySection>) => sections.flatMap((section) => (section.type === 'dressCode' ? section.data.colors : []));
        expect(colors(everySection(fresh('WEDDING'), sectionCopy('el')))).toEqual([]);
        expect(colors(everySection(event('WEDDING'), sectionCopy('el')))).toHaveLength(5);
    });

    it("starts the date in the default look's layout on a new event only (KAN-346)", () => {
        const style = (sections: ReturnType<typeof everySection>) => sections.flatMap((section) => (section.type === 'date' ? [section.data.displayStyle] : []));
        expect(style(everySection(fresh('WEDDING'), sectionCopy('el')))).toEqual(['editorial']);
        expect(style(everySection(event('WEDDING'), sectionCopy('el')))).not.toContain('editorial');
        expect(style(starterSections(event('WEDDING'), sectionCopy('el')))).not.toContain('editorial');
    });

    // The rest are the setup guide's tiles: in the invitation once the host picks them there, or adds them with + (owner, 2026-12-27).
    it('gives a new event only the sections its guide has no tile for, and RSVP', () => {
        const startOf = (type: string, ...tools: string[]) =>
            typesOf(starterSections(fresh(type, 'rsvp', 'schedule', 'wishbook', 'playlist', ...tools), sectionCopy('el')));
        expect(startOf('WEDDING', 'wishlist', 'quiz_polls')).toEqual(['invitation', 'date', 'countdown', 'locations', 'feedRsvp']);
        expect(startOf('BAPTISM', 'wishlist', 'quiz_polls')).toEqual(['invitation', 'baby', 'date', 'countdown', 'locations', 'feedRsvp']);
        expect(startOf('GRADUATION')).toEqual(['invitation', 'graduates', 'date', 'countdown', 'locations', 'feedRsvp']);
        for (const [type, ...tools] of [['BIRTHDAY', 'wishlist'], ['BABY_SHOWER', 'wishlist'], ['GENDER_REVEAL', 'wishlist', 'he_or_she']]) {
            expect(startOf(type, ...tools)).toEqual(['invitation', 'date', 'countdown', 'locations', 'feedRsvp']);
        }
    });

    it('gives a type without a guide every section', () => {
        const own = fresh('CORPORATE', 'rsvp', 'wishbook');
        expect(starterSections(own, sectionCopy('el'))).toEqual(everySection(own, sectionCopy('el')));
    });

    it("places a section added later where a new event's order has it", () => {
        const wedding = fresh('WEDDING', 'schedule', 'wishbook');
        const every = everySection(wedding, sectionCopy('el'));
        const start = starterSections(wedding, sectionCopy('el'));
        const placed = (key: string, sections = start) => readyPlace(sections, every.find((section) => typesOf([section])[0] === key)!);
        expect(placed('coupleProfiles')).toEqual({ after: 'feed-start-locations' });
        expect(placed('schedule')).toEqual({ after: 'feed-start-locations' });
        expect(placed('faq')).toEqual({ after: 'feed-feedRsvp' });
        expect(placed('wishbook')).toEqual({ after: 'feed-feedRsvp' });
        expect(placed('wishbook', every)).toEqual({ after: 'feed-start-gift' });
        // Nothing that goes before it is there: the end.
        expect(placed('faq', [])).toBeNull();
    });

    it('is valid with one RSVP on a new event; an older one keeps its short list and RSVP last', () => {
        expect(starterSections(event('WEDDING'), sectionCopy('el'))).toHaveLength(6);
        for (const type of ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GRADUATION']) {
            const layout = defaultFeedLayout({ sections: everySection(event(type), sectionCopy('el')) });
            expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
            expect(layout.sections.at(-1)?.type).toBe('feedRsvp');
            const ready = defaultFeedLayout({ sections: everySection(fresh(type), sectionCopy('el')) });
            expect(invitationDocumentSchema.safeParse(ready).success).toBe(true);
            expect(ready.sections.filter((section) => section.type === 'feedRsvp')).toHaveLength(1);
            expect(new Set(ready.sections.map((section) => section.id)).size).toBe(ready.sections.length);
        }
    });
});

describe('starterSections (KAN-295)', () => {
    it('makes every section shown, with fixed ids', () => {
        const sections = starterSections(event('BAPTISM'), sectionCopy('el'));
        expect(sections.every((section) => section.visible)).toBe(true);
        expect(sections.map((section) => section.id)).toEqual(starterSections(event('BAPTISM'), sectionCopy('el')).map((section) => section.id));
        expect(sections[0].id).toBe('feed-start-baby');
    });

    it('goes into a new feed before RSVP, which stays last, and all of it shown', () => {
        const layout = defaultFeedLayout({ sections: starterSections(event('WEDDING'), sectionCopy('el')) });
        expect(layout.sections.map((section) => section.type)).toEqual([
            'feedCover',
            'feedDetails',
            'invitation',
            'date',
            'countdown',
            'locations',
            'gallery',
            'contact',
            'feedRsvp',
        ]);
        expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
        expect(feedFrame(layout, { ended: false, rsvpMoves: true }).middle.map((section) => section.type)).toEqual([
            'invitation',
            'date',
            'countdown',
            'locations',
            'gallery',
            'contact',
            'feedRsvp',
        ]);
    });

    it("gives every type a valid layout; Graduation's Graduates section takes its people from the cover (KAN-306)", () => {
        for (const type of ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GRADUATION']) {
            expect(invitationDocumentSchema.safeParse(defaultFeedLayout({ sections: starterSections(event(type), sectionCopy('el')) })).success).toBe(true);
        }
        const graduates = starterSections(event('GRADUATION'), sectionCopy('el')).find((section) => section.type === 'graduates');
        expect(graduates).toMatchObject({ id: 'feed-start-graduates', visible: true });
        expect(graduates?.data).not.toHaveProperty('graduates');
    });

    it('is the stand-in for an event with no saved layout, never over a saved one', () => {
        const sections = starterSections(event('BIRTHDAY'), sectionCopy('el'));
        expect(readFeedLayout(null, null, { sections }).document.sections).toHaveLength(3 + BIRTHDAY.length);
        const saved: FeedLayoutDto = { themeSlug: null, revision: 2, document: defaultFeedLayout(), design: null, imageUrls: {}, updatedAt: '' };
        expect(readFeedLayout(saved, null, { sections }).document.sections).toHaveLength(3);
    });
});
