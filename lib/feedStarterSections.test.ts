import { describe, expect, it } from 'vitest';

import type { EventModuleResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, feedFrame, readFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, everySection, STARTER_SECTIONS_SINCE, type StarterEvent, starterSections, starterSectionTypes } from '@/lib/feedStarterSections';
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

describe('everySection', () => {
    const typesOf = (sections: ReturnType<typeof everySection>) =>
        sections.map((section) => (section.type === 'feedModule' ? section.data.module : section.type));

    it("holds the type's whole Add list without Photo and Blank, then the tools the event has", () => {
        const modules = [on('save_my_date'), on('rsvp'), on('vendors'), on('wishbook')];
        expect(typesOf(everySection(event('WEDDING', { modules }), sectionCopy('el')))).toEqual([
            'invitation',
            'coupleNames',
            'coupleProfiles',
            'parentsPhoto',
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
            'vendors',
        ]);
    });

    it('leaves the Gift section to the gift list tool, and is empty without Save my date', () => {
        const modules = [on('save_my_date'), on('wishlist')];
        const types = typesOf(everySection(event('BAPTISM', { modules }), sectionCopy('el')));
        expect(types).not.toContain('gift');
        expect(types.at(-1)).toBe('wishlist');
        expect(everySection(event('WEDDING', { modules: [] }), sectionCopy('el'))).toEqual([]);
    });

    it('is what a new event starts with, valid and with RSVP last; an older one keeps its short list', () => {
        const fresh = event('WEDDING', { createdAt: EVERY_SECTION_SINCE });
        expect(starterSections(fresh, sectionCopy('el'))).toEqual(everySection(fresh, sectionCopy('el')));
        expect(starterSections(event('WEDDING'), sectionCopy('el'))).toHaveLength(6);
        for (const type of ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GRADUATION']) {
            const layout = defaultFeedLayout({ sections: everySection(event(type), sectionCopy('el')) });
            expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
            expect(layout.sections.at(-1)?.type).toBe('feedRsvp');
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
