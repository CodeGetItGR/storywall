import { describe, expect, it } from 'vitest';

import { type AdminInvitationThemeDto, BLANK_THEME_DESIGN, blankThemeDocument } from '@/lib/adminInvitationThemes';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { readThemeFeed, THEME_FEED_EVENT_ID, themeFeedEvent, themeFeedTitle } from '@/lib/themeFeed';

function theme(overrides: Partial<AdminInvitationThemeDto> = {}): AdminInvitationThemeDto {
    return {
        id: 't1',
        eventType: 'WEDDING',
        status: 'DRAFT',
        name: 'Γάμος 001',
        slug: 'gamos-001',
        code: 'W001',
        description: null,
        cardColor: null,
        seoTitle: null,
        seoDescription: null,
        ogImageAssetId: null,
        cardThumbAssetId: null,
        productPhotos: [],
        sortOrder: 3,
        design: BLANK_THEME_DESIGN as unknown as Record<string, unknown>,
        document: blankThemeDocument('WEDDING', 'gamos-001') as unknown as Record<string, unknown>,
        revision: 4,
        assets: [{ assetId: 'cover', url: 'https://cdn.test/cover.webp', contentType: 'image/webp', width: 10, height: 10, byteSize: 100 }],
        updatedAt: '2026-11-01T10:00:00Z',
        ...overrides,
    };
}

const withTop = (elements: InvitationSection['elements']): InvitationDocument => ({
    ...blankThemeDocument('WEDDING', 'gamos-001'),
    sections: [{ ...SAMPLE_SECTIONS.top, elements } as InvitationSection],
});
const title = (id: string, text: string) => ({ id, kind: 'text', role: 'title', text, style: {} }) as InvitationSection['elements'][number];

describe('themeFeedTitle', () => {
    it("takes the names the theme's top shows", () => {
        expect(themeFeedTitle('WEDDING', withTop([title('a', 'Ελένη'), title('b', 'Νίκος')]))).toBe('Ελένη & Νίκος');
        expect(themeFeedTitle('BAPTISM', withTop([title('a', 'Αλέξανδρος')]))).toBe('Αλέξανδρος');
    });

    it("falls back to the samples' names without them", () => {
        expect(themeFeedTitle('WEDDING', withTop([]))).toBe('Μαρία & Γιάννης');
        expect(themeFeedTitle('BAPTISM', withTop([]))).toBe('Μαρία');
        expect(themeFeedTitle('WEDDING', withTop([title('a', '  ')]))).toBe('Μαρία & Γιάννης');
    });
});

describe('themeFeedEvent', () => {
    it('counts as a new event, so the theme is drawn as new events draw it', () => {
        expect(Date.parse(themeFeedEvent('WEDDING', 'x').createdAt)).toBeGreaterThanOrEqual(Date.parse(EVERY_SECTION_SINCE));
    });

    it("is the sample's date and place, Save my date on and nothing else", () => {
        const event = themeFeedEvent('WEDDING', 'Μαρία & Γιάννης');
        expect(event.id).toBe(THEME_FEED_EVENT_ID);
        expect(event.schedule).toMatchObject({ startAt: '2026-07-12T15:00:00Z', timezone: 'Europe/Athens' });
        expect(event.location).toMatchObject({ name: 'Ιερός Ναός Αγίου Νικολάου', address: 'Παραλία Ρόδου' });
        expect(event.modules.map((module) => [module.moduleKey, module.isEnabled, module.isAvailable])).toEqual([['save_my_date', true, true]]);
        expect(event.description).toBeNull();
    });
});

describe('readThemeFeed', () => {
    it("opens on the theme's feed version when it has one", () => {
        const feedDocument = { ...defaultFeedLayout(), themeId: 'gamos-001', overrides: { backgroundColor: '#112233' } };
        const feed = readThemeFeed(theme({ feedDocument: feedDocument as unknown as Record<string, unknown> }));
        expect(feed.layout.document.overrides.backgroundColor).toBe('#112233');
        expect(feed.layout.document.sections.map((section) => section.id)).toEqual(feedDocument.sections.map((section) => section.id));
        expect(feed).toMatchObject({ revision: 4, layout: { revision: 4, themeSlug: 'gamos-001' } });
    });

    it('opens without one on what a host picking the theme gets', () => {
        const feed = readThemeFeed(theme());
        expect(feed.layout.document.themeId).toBe(blankThemeDocument('WEDDING', 'gamos-001').themeId);
        expect(feed.layout.document.sections.map((section) => section.type)).toEqual(expect.arrayContaining(['feedCover', 'feedRsvp']));
        expect(feed.event.title).toBe('Μαρία & Γιάννης');
    });

    it("throws on a feed version it can't read, so a save never replaces it", () => {
        const feedDocument = { ...defaultFeedLayout(), themeId: 'gamos-001', fromANewerVersion: true };
        expect(() => readThemeFeed(theme({ feedDocument: feedDocument as unknown as Record<string, unknown> }))).toThrow();
    });

    it("throws on a theme the feed can't draw", () => {
        expect(() => readThemeFeed(theme({ design: { nope: true } }))).toThrow();
    });
});
