import { describe, expect, it } from 'vitest';

import type { FeedLayoutDto } from '@/lib/api/types';
import { FEED_ADD_TYPES } from '@/lib/feedAddList';
import {
    defaultFeedLayout,
    feedFrame,
    PAID_FEED_SECTION_TYPES,
    readFeedLayout,
    shellsFeedBlock,
    usesInvitationLook,
    WALL_THEME_ID,
    wallThemeDesign,
    withoutSaveMyDateSections,
} from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { invitationDocumentSchema } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const dressCode = SAMPLE_SECTIONS.dressCode as InvitationSection;
const faq = SAMPLE_SECTIONS.faq as InvitationSection;

function layoutWith(...extra: InvitationSection[]) {
    const base = defaultFeedLayout();
    return { ...base, sections: [...base.sections, ...extra] };
}

describe('defaultFeedLayout', () => {
    it('is a valid document on the wall theme with the three feed blocks in order', () => {
        const layout = defaultFeedLayout();
        expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
        expect(layout.themeId).toBe(WALL_THEME_ID);
        expect(layout.sections.map((section) => section.type)).toEqual(['feedCover', 'feedDetails', 'feedRsvp']);
    });
});

describe('feedFrame', () => {
    it('puts cover and RSVP in their places whatever the order, and draws no details block', () => {
        const base = defaultFeedLayout();
        const [cover, details, rsvp] = base.sections;
        const frame = feedFrame({ ...base, sections: [rsvp, dressCode, details, faq, cover] }, { ended: false });
        expect(frame.cover.type).toBe('feedCover');
        expect(frame.rsvp?.type).toBe('feedRsvp');
        expect(frame.middle.some((section) => section.type === 'feedDetails')).toBe(false);
        expect(frame.middle.map((section) => section.type)).toEqual(['dressCode', 'faq']);
    });

    it('leaves out hidden blocks but always keeps the cover', () => {
        const base = defaultFeedLayout();
        const sections = base.sections.map((section) => ({ ...section, visible: false }));
        const frame = feedFrame({ ...base, sections: [...sections, { ...faq, visible: false }] }, { ended: false });
        expect(frame.cover.type).toBe('feedCover');
        expect(frame.rsvp).toBeNull();
        expect(frame.middle).toEqual([]);
    });

    it('keeps the shown blocks in order once the event has ended, but drops RSVP (KAN-323)', () => {
        const layout = layoutWith(dressCode, { ...faq, visible: false });
        const frame = feedFrame(layout, { ended: true });
        expect(frame.middle.map((section) => section.type)).toEqual(['dressCode']);
        expect(frame.middle).toEqual(feedFrame(layout, { ended: false }).middle);
        expect(frame.rsvp).toBeNull();
    });
});

describe('usesInvitationLook and shellsFeedBlock', () => {
    it("draws today's feed for the plain default layout", () => {
        const layout = defaultFeedLayout();
        expect(usesInvitationLook(layout)).toBe(false);
        expect(layout.sections.some((section) => shellsFeedBlock(layout.themeId, section))).toBe(false);
    });

    it('uses the invitation look for a Save my date block, a styled block or a Save my date theme', () => {
        expect(usesInvitationLook(layoutWith(dressCode))).toBe(true);
        const styled = defaultFeedLayout();
        styled.sections[1] = { ...styled.sections[1], style: { ...styled.sections[1].style, background: { kind: 'color', color: '#ffeeee' } } };
        expect(usesInvitationLook(styled)).toBe(true);
        expect(shellsFeedBlock(styled.themeId, styled.sections[1])).toBe(true);
        const themed = { ...defaultFeedLayout(), themeId: 'olive-garden' };
        expect(usesInvitationLook(themed)).toBe(true);
        expect(shellsFeedBlock(themed.themeId, themed.sections[0])).toBe(true);
    });
});

describe('wallThemeDesign', () => {
    it("takes the event theme's colours", () => {
        const design = wallThemeDesign({ presetKey: 'p', backgroundColor: '#AABBCC', illustrationUrl: '', titleColor: '#112233', headingFont: null });
        expect(design.colors).toMatchObject({ primary: '#112233', secondary: '#AABBCC' });
        expect(design.textAnimation).toBe('none');
        expect(design.elements).toEqual([]);
    });

    it('falls back to the app look without a theme', () => {
        expect(wallThemeDesign(null).colors.secondary).toBe('#FFFFFF');
    });
});

describe('readFeedLayout', () => {
    const dto = (over: Partial<FeedLayoutDto>): FeedLayoutDto => ({
        themeSlug: null,
        revision: 4,
        document: layoutWith(dressCode),
        design: null,
        imageUrls: { 'm-1': 'https://img/1.webp' },
        updatedAt: '2026-11-21T10:00:00Z',
        ...over,
    });

    it('draws the default layout when nothing is saved', () => {
        const view = readFeedLayout(null, null);
        expect(view.document).toEqual(defaultFeedLayout());
        expect(view.revision).toBe(0);
    });

    it('reads a wall-theme layout with its images', () => {
        const view = readFeedLayout(dto({}), null);
        expect(view.document.sections.map((section) => section.type)).toContain('dressCode');
        expect(view.revision).toBe(4);
        expect(view.media('m-1')).toBe('https://img/1.webp');
        expect(view.themeSlug).toBeNull();
    });

    it('reads a Save my date theme', () => {
        const document = { ...layoutWith(dressCode), themeId: 'olive-garden' };
        const view = readFeedLayout(dto({ themeSlug: 'olive-garden', document, design: SAMPLE_THEME }), null);
        expect(view.theme).toEqual(SAMPLE_THEME);
        expect(view.themeSlug).toBe('olive-garden');
        expect(view.design).toBeNull();
    });

    describe('with a design made of files (KAN-363)', () => {
        const pack = { format: 1, colors: { page: '#fdf3df' } };
        const design = { ...SAMPLE_THEME, fonts: { title: 'Playpen Sans', body: 'Playpen Sans' } };
        const circus = (over: Partial<FeedLayoutDto> = {}) =>
            dto({ themeSlug: 'circus', document: { ...layoutWith(dressCode), themeId: 'circus' }, design, pack, ...over });

        it('hands the design on as it came, with its fonts as CSS names them', () => {
            const view = readFeedLayout(circus(), null);
            expect(view.design).toEqual({ slug: 'circus', pack, urls: { 'm-1': 'https://img/1.webp' } });
            expect(view.design?.pack).toBe(pack);
            expect(view.theme.fonts.title).toBe("'Playpen Sans','Playpen Sans Fallback',sans-serif");
        });

        it('has none on the wall theme, or for a theme whose colours and fonts it cannot read', () => {
            expect(readFeedLayout(circus({ document: layoutWith(dressCode) }), null).design).toBeNull();
            expect(readFeedLayout(circus({ design: { broken: true } }), null).design).toBeNull();
        });
    });

    it("puts the theme's frame on the cover of a layout saved before the frame went there (KAN-329)", () => {
        const document = { ...layoutWith(dressCode), themeId: 'olive-garden' };
        const cover = readFeedLayout(dto({ themeSlug: 'olive-garden', document, design: SAMPLE_THEME }), null).document.sections.find(
            (section) => section.type === 'feedCover',
        );
        expect(cover?.elements.filter((element) => element.kind === 'photoFrame')).toMatchObject([{ frameId: SAMPLE_THEME.frames[0].id }]);
        // The wall theme has no frames: the cover stays as saved.
        const wall = readFeedLayout(dto({ document: layoutWith(dressCode) }), null).document.sections.find((section) => section.type === 'feedCover');
        expect(wall?.elements.some((element) => element.kind === 'photoFrame')).toBe(false);
    });

    it('drops the Description block a layout saved before KAN-324 still holds, keeping the rest', () => {
        const saved = layoutWith(dressCode);
        const description = { ...saved.sections[0], id: 'feed-feedDescription', type: 'feedDescription', name: 'feedDescription', data: {} };
        const document = { ...saved, sections: [saved.sections[0], saved.sections[1], description, ...saved.sections.slice(2)] };
        const view = readFeedLayout(dto({ document }), null);
        expect(view.document.sections.map((section) => section.type)).toEqual(['feedCover', 'feedDetails', 'feedRsvp', 'dressCode']);
    });

    it('falls back to the default layout for a document it cannot read, keeping the revision', () => {
        const view = readFeedLayout(dto({ document: { schemaVersion: 1, nonsense: true } }), null);
        expect(view.document).toEqual(defaultFeedLayout());
        expect(view.revision).toBe(4);
    });

    it('falls back to the wall look for a theme design it cannot read', () => {
        const document = { ...layoutWith(dressCode), themeId: 'olive-garden' };
        const view = readFeedLayout(dto({ themeSlug: 'olive-garden', document, design: { broken: true } }), null);
        expect(view.document.themeId).toBe(WALL_THEME_ID);
        expect(view.theme).toEqual(wallThemeDesign(null));
    });
});

describe('feedFrame with a movable RSVP', () => {
    const dress = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };
    const faqBlock = { ...faq, id: 'faq' };
    const [cover, details, rsvp] = defaultFeedLayout().sections;
    const layout = { ...defaultFeedLayout(), sections: [cover, details, faqBlock, rsvp, dress] };

    it('keeps RSVP in its fixed place without Save my date', () => {
        const frame = feedFrame(layout, { ended: false, rsvpMoves: false });
        expect(frame.middle.map((section) => section.id)).toEqual(['faq', 'dress']);
        expect(frame.rsvp?.id).toBe('feed-feedRsvp');
    });

    it('draws RSVP where the host put it with Save my date', () => {
        const frame = feedFrame(layout, { ended: false, rsvpMoves: true });
        expect(frame.middle.map((section) => section.id)).toEqual(['faq', 'feed-feedRsvp', 'dress']);
        expect(frame.rsvp).toBeNull();
    });

    it('leaves a hidden RSVP out either way', () => {
        const hidden = {
            ...layout,
            sections: layout.sections.map((section) => (section.type === 'feedRsvp' ? { ...section, visible: false } : section)),
        };
        expect(feedFrame(hidden, { ended: false, rsvpMoves: true }).middle.some((section) => section.type === 'feedRsvp')).toBe(false);
    });

    it('drops RSVP from the middle after the event, keeping the rest in order (KAN-323)', () => {
        const frame = feedFrame(layout, { ended: true, rsvpMoves: true });
        expect(frame.middle.map((section) => section.id)).toEqual(['faq', 'dress']);
        expect(frame.rsvp).toBeNull();
    });
});

describe('the paid feed types', () => {
    it('hold every type the Add section lists offer', () => {
        expect(FEED_ADD_TYPES.filter((type) => !(PAID_FEED_SECTION_TYPES as readonly string[]).includes(type))).toEqual([]);
    });
});

describe('feed sections in the frame', () => {
    it('lists the shown feed sections in their own place, never in the middle, after the event too', () => {
        const prompt = { ...SAMPLE_SECTIONS.feedPrompt, id: 'p' } as InvitationSection;
        const hidden = { ...SAMPLE_SECTIONS.feedSchedule, id: 's', visible: false } as InvitationSection;
        const layout = layoutWith(prompt, hidden);
        const frame = feedFrame(layout, { ended: false });
        expect(frame.feed.map((section) => section.id)).toEqual(['p']);
        expect(frame.middle).toEqual([]);
        expect(feedFrame(layout, { ended: true }).feed.map((section) => section.id)).toEqual(['p']);
    });

    it('drops the Save my date sections, module blocks too, from what an event without the module shows', () => {
        const prompt = { ...SAMPLE_SECTIONS.feedPrompt, id: 'p' } as InvitationSection;
        const shown = withoutSaveMyDateSections(
            layoutWith(
                { ...faq, id: 'faq' },
                feedModuleSection('quiz_polls', () => 'module'),
                prompt,
            ),
        );
        expect(shown.sections.map((section) => section.id)).toEqual(['feed-feedCover', 'feed-feedDetails', 'feed-feedRsvp', 'p']);
    });
});

describe('the starter prompt (KAN-303)', () => {
    const prompt = (layout: ReturnType<typeof defaultFeedLayout>) => layout.sections.find((section) => section.type === 'feedPrompt');

    it('adds a shown prompt with the text after the three feed blocks, only when given one', () => {
        expect(prompt(defaultFeedLayout())).toBeUndefined();
        const layout = defaultFeedLayout({ promptText: 'Then & now: post an old photo with the graduate' });
        expect(layout.sections.map((section) => section.type)).toEqual(['feedCover', 'feedDetails', 'feedRsvp', 'feedPrompt']);
        expect(prompt(layout)).toMatchObject({
            id: 'feed-feedPrompt',
            visible: true,
            data: { text: 'Then & now: post an old photo with the graduate' },
        });
        expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
    });

    it('draws the prompt in Feed mode', () => {
        expect(feedFrame(defaultFeedLayout({ promptText: 'Then & now' }), { ended: false }).feed.map((section) => section.type)).toEqual([
            'feedPrompt',
        ]);
    });

    it('is the stand-in for an event with no saved layout, never over a saved one', () => {
        expect(prompt(readFeedLayout(null, null, { promptText: 'Then & now' }).document)).toBeDefined();
        const saved: FeedLayoutDto = { themeSlug: null, revision: 3, document: defaultFeedLayout(), design: null, imageUrls: {}, updatedAt: '' };
        expect(prompt(readFeedLayout(saved, null, { promptText: 'Then & now' }).document)).toBeUndefined();
    });
});
