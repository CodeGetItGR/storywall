import { afterEach, describe, expect, it, vi } from 'vitest';

import { defaultFeedLayout, PLAIN_FEED_STYLE, WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { createFeedModeSection } from '@/lib/feedSections';
import {
    invitationThemeChoice,
    planFeedThemeSwitch,
    planFeedWallSwitch,
    readThemeChoice,
    themeCardTitleLook,
} from '@/lib/feedThemes';
import { FEED_BLOCK_FALLBACK_STYLE, PAGE_BACKGROUND } from '@/lib/feedThemeStyles';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { FEED_SECTION_TYPES, type InvitationSection } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';

// The sheet's colour controls are off for now (lib/feedColorControls.ts); the tests of a host's own colour turn them on.
const colors = vi.hoisted(() => ({ on: false }));
vi.mock('@/lib/feedColorControls', () => ({
    get FEED_SECTION_COLORS() {
        return colors.on;
    },
}));

afterEach(() => {
    colors.on = false;
});

// A theme section with its own colour and padding, so a test can tell whose look a block took.
function styled(type: NewSectionType, color: string, paddingY = 24): InvitationSection {
    return { ...createSection(type, 'WEDDING'), style: { ...FEED_BLOCK_FALLBACK_STYLE, background: { kind: 'color', color }, paddingY } } as InvitationSection;
}

// The same with its own text contrast, which the look keeps too: the theme's own heights are left out.
function written(type: NewSectionType, color: string, textContrast: SectionStyle['textContrast']): InvitationSection {
    const section = styled(type, color);
    return { ...section, style: { ...section.style, textContrast } } as InvitationSection;
}

function withBackground(type: NewSectionType, background: SectionStyle['background']): InvitationSection {
    return { ...createSection(type, 'WEDDING'), style: { ...FEED_BLOCK_FALLBACK_STYLE, background } } as InvitationSection;
}

// The framed photo's own switches are in lib/feedThemeFrame.test.ts.
const NO_FRAMES = { ...SAMPLE_THEME, frames: [] };

const PAGE = { kind: 'theme', slot: 'auto' } as const;

function themeDocument(sections: InvitationSection[]): InvitationDocument {
    return { ...defaultFeedLayout(), themeId: 'rose-garden', sections };
}

const target = (sections: InvitationSection[]) => ({ document: themeDocument(sections), theme: NO_FRAMES, imageIds: new Set<string>() });
const byType = (document: InvitationDocument, type: string) => document.sections.find((section) => section.type === type)!;

// Feed mode's sections as a host filled them: a prompt, pinned photos, a hidden schedule.
const FEED_MODE_SECTIONS = [
    { ...createFeedModeSection('feedPrompt', () => 'prompt'), data: { text: 'Show us your best dance move' } },
    { ...createFeedModeSection('feedPinned', () => 'pinned'), data: { photos: [{ id: 'photo-1', image: { source: 'media', mediaId: 'img-1' } }] } },
    { ...createFeedModeSection('feedSchedule', () => 'schedule'), visible: false },
] as InvitationSection[];

// Two module blocks around the feed's own blocks.
const MODULE_BLOCKS = [feedModuleSection('playlist', () => 'playlist'), feedModuleSection('quiz_polls', () => 'quiz')];
const TWO_MODULES = [MODULE_BLOCKS[0], ...defaultFeedLayout().sections, MODULE_BLOCKS[1]];
const moduleBlocks = (document: InvitationDocument) => document.sections.filter((section) => section.type === 'feedModule');
// A section's content without its text colour and font, which the plain look leaves out.
function createSectionData(section: InvitationSection) {
    const data = { ...(section.data as Record<string, unknown>) };
    delete data.textColor;
    delete data.font;
    return data;
}
const ids = (sections: readonly InvitationSection[]) => sections.map((section) => section.id);

describe('theme choices', () => {
    it('marks a Save my date card apart from wall presets', () => {
        expect(readThemeChoice(invitationThemeChoice('rose-garden'))).toBe('rose-garden');
        expect(readThemeChoice('preset-1')).toBeNull();
        expect(readThemeChoice(null)).toBeNull();
    });
});

describe('planFeedThemeSwitch', () => {
    it("gives the date the theme's own layout, in place of the default look's (KAN-346)", () => {
        const date = (displayStyle: 'editorial' | 'calendar') => {
            const section = styled('date', '#222222');
            return { ...section, data: { ...section.data, displayStyle } } as InvitationSection;
        };
        const next = planFeedThemeSwitch({ ...defaultFeedLayout(), sections: [date('editorial')] }, target([date('calendar')]), new Set());
        expect(byType(next, 'date').data).toMatchObject({ displayStyle: 'calendar' });
    });

    it("gives each feed block the look of the theme's matching section", () => {
        const next = planFeedThemeSwitch(
            defaultFeedLayout(),
            target([written('top', '#111111', 'light'), written('date', '#222222', 'base'), written('rsvp', '#444444', 'light')]),
            new Set(),
        );
        expect(next.themeId).toBe('rose-garden');
        expect(byType(next, 'feedCover').style.textContrast).toBe('light');
        expect(byType(next, 'feedDetails').style.textContrast).toBe('base');
        expect(byType(next, 'feedRsvp').style.textContrast).toBe('light');
        expect(next.sections.every(({ style }) => style.paddingY === undefined)).toBe(true);
    });

    it('takes the countdown for details when the theme has no date', () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), target([written('countdown', '#555555', 'light')]), new Set());
        expect(byType(next, 'feedDetails').style.textContrast).toBe('light');
    });

    it('gives every block the background its theme gives that section', () => {
        const faq = createSection('faq', 'WEDDING');
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, faq] };
        const next = planFeedThemeSwitch(
            current,
            target([
                withBackground('top', { kind: 'theme', slot: 'top' }),
                withBackground('invitation', { kind: 'theme', slot: 'content' }),
                withBackground('rsvp', { kind: 'color', color: '#444444' }),
                withBackground('faq', { kind: 'image', image: { source: 'theme', assetId: 'a-faq' } }),
            ]),
            new Set(),
        );
        expect(byType(next, 'feedCover').style.background).toEqual({ kind: 'theme', slot: 'top' });
        expect(byType(next, 'feedDetails').style.background).toEqual(PAGE);
        expect(byType(next, 'feedRsvp').style.background).toEqual({ kind: 'color', color: '#444444' });
        expect(byType(next, 'faq').style.background).toEqual({ kind: 'image', image: { source: 'theme', assetId: 'a-faq' } });
    });

    it("leaves no colour of the last theme's behind while hosts have no colour controls", () => {
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, styled('faq', '#B5BFA6')] };
        expect(byType(planFeedThemeSwitch(current, target([]), new Set()), 'faq').style.background).toEqual(PAGE);
        const wall = planFeedWallSwitch(current, wallThemeDesign(null), 'WEDDING', new Set());
        expect(byType(wall, 'faq').style.background).toEqual(createSection('faq', 'WEDDING').style.background);
    });

    it("keeps the host's own colour or photo with its section, never a theme image", () => {
        colors.on = true;
        const own = styled('faq', '#B5BFA6');
        const photo = withBackground('dressCode', { kind: 'image', image: { source: 'media', mediaId: 'mine' } });
        const themePhoto = withBackground('contact', { kind: 'image', image: { source: 'media', mediaId: 'theme-1' } });
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, own, photo, themePhoto] };
        const next = planFeedThemeSwitch(current, target([styled('faq', '#111111'), styled('dressCode', '#222222'), styled('contact', '#333333')]), new Set(['theme-1']));
        expect(byType(next, 'faq').style.background).toEqual({ kind: 'color', color: '#B5BFA6' });
        expect(byType(next, 'dressCode').style.background).toEqual({ kind: 'image', image: { source: 'media', mediaId: 'mine' } });
        expect(byType(next, 'contact').style.background).toEqual({ kind: 'color', color: '#333333' });
        const wall = planFeedWallSwitch(current, wallThemeDesign(null), 'WEDDING', new Set(['theme-1']));
        expect(byType(wall, 'faq').style.background).toEqual({ kind: 'color', color: '#B5BFA6' });
        expect(byType(wall, 'dressCode').style.background).toEqual({ kind: 'image', image: { source: 'media', mediaId: 'mine' } });
        expect(byType(wall, 'contact').style.background).toEqual(PAGE);
    });

    it('keeps a block the theme has no kind for shown, in the plain look on the page (KAN-334)', () => {
        const dressCode = withBackground('dressCode', { kind: 'theme', slot: 'top' });
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, dressCode] };
        const next = planFeedThemeSwitch(current, target([]), new Set());
        const kept = byType(next, 'dressCode');
        expect(kept.visible).toBe(true);
        expect(kept.hiddenByTheme).toBeUndefined();
        expect(kept.style).toEqual(FEED_BLOCK_FALLBACK_STYLE);
    });

    it("keeps the host's Contact shown on a theme that only has the couple's contact (KAN-334)", () => {
        const contact = { ...createSection('contact', 'WEDDING'), data: { ...createSection('contact', 'WEDDING').data, textColor: '#123456' } } as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, contact] };
        const next = planFeedThemeSwitch(current, target([styled('coupleContact', '#222222')]), new Set());
        const kept = byType(next, 'contact');
        expect(kept).toMatchObject({ id: contact.id, visible: true, style: { ...FEED_BLOCK_FALLBACK_STYLE, background: { kind: 'color', color: '#222222' } } });
        expect(kept.data).toEqual(createSectionData(contact));
    });

    it('brings back a block an earlier switch hid, even when the new theme has no kind for it', () => {
        const contact = { ...withBackground('contact', PAGE), visible: false, hiddenByTheme: true } as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, contact] };
        const next = planFeedThemeSwitch(current, target([]), new Set());
        expect(byType(next, 'contact').visible).toBe(true);
        expect(byType(next, 'contact').hiddenByTheme).toBeUndefined();
    });

    it('leaves a block the host hid hidden', () => {
        const contact = { ...withBackground('contact', PAGE), visible: false } as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, contact] };
        const next = planFeedThemeSwitch(current, target([]), new Set());
        expect(byType(next, 'contact').visible).toBe(false);
    });

    it("drops the old theme's pictures from a block the new theme has no kind for", () => {
        const picture = { id: 'deco', kind: 'image', image: { source: 'theme', assetId: 'old-flower' } };
        const dressCode = { ...withBackground('dressCode', PAGE), elements: [picture] } as unknown as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, dressCode] };
        const next = planFeedThemeSwitch(current, target([]), new Set());
        expect(byType(next, 'dressCode').elements).toEqual([]);
    });

    it("gives a block the theme's background when the theme has no match", () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), target([styled('top', '#111111')]), new Set());
        expect(byType(next, 'feedRsvp').style).toEqual(FEED_BLOCK_FALLBACK_STYLE);
    });

    it('keeps the host order', () => {
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections].reverse() };
        const next = planFeedThemeSwitch(current, target([]), new Set());
        expect(next.sections.map((section) => section.type)).toEqual(['feedRsvp', 'feedDetails', 'feedCover']);
    });

    it("keeps Feed mode's sections as they are, in the plain feed style", () => {
        const onAnotherLook = FEED_MODE_SECTIONS.map((section) => ({ ...section, style: FEED_BLOCK_FALLBACK_STYLE }) as InvitationSection);
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, ...onAnotherLook] };
        const next = planFeedThemeSwitch(current, target([styled('top', '#111111')]), new Set());
        expect(next.sections.slice(-3)).toEqual(FEED_MODE_SECTIONS);
        expect(next.sections.slice(-3).some((section) => section.hiddenByTheme)).toBe(false);
    });

    it('keeps a module block shown, with its module, in the plain feed style', () => {
        const playlist = feedModuleSection('playlist', () => 'playlist');
        const onAnotherLook = { ...playlist, style: FEED_BLOCK_FALLBACK_STYLE } as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, onAnotherLook] };
        const next = planFeedThemeSwitch(current, target([styled('top', '#111111')]), new Set());
        expect(byType(next, 'feedModule')).toEqual(playlist);
    });

    it('keeps two module blocks, each with its own module, at their places', () => {
        const next = planFeedThemeSwitch({ ...defaultFeedLayout(), sections: TWO_MODULES }, target([styled('top', '#111111')]), new Set());
        expect(moduleBlocks(next)).toEqual(MODULE_BLOCKS);
        expect(ids(next.sections)).toEqual(ids(TWO_MODULES));
    });

    it('shows a module block an earlier switch hid, and leaves one the host hid', () => {
        const hidden = { ...feedModuleSection('playlist', () => 'playlist'), visible: false };
        const switchTo = (block: InvitationSection) =>
            byType(planFeedThemeSwitch({ ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, block] }, target([]), new Set()), 'feedModule');
        const restored = switchTo({ ...hidden, hiddenByTheme: true });
        expect(restored.visible).toBe(true);
        expect(restored.hiddenByTheme).toBeUndefined();
        const kept = switchTo(hidden);
        expect(kept.visible).toBe(false);
        expect(kept.hiddenByTheme).toBeUndefined();
    });
});

describe('planFeedThemeSwitch with a feed version (KAN-280)', () => {
    // The admin's feed version: the cover on a colour, RSVP on a photo saved before KAN-327, a FAQ, on a dark page.
    const feedVersion = (): InvitationDocument => ({
        ...themeDocument([]),
        overrides: { backgroundColor: '#101820' },
        sections: [
            { ...byType(defaultFeedLayout(), 'feedCover'), style: { ...FEED_BLOCK_FALLBACK_STYLE, background: { kind: 'color', color: '#AA0000' }, paddingY: 11 } },
            { ...byType(defaultFeedLayout(), 'feedRsvp'), style: { ...FEED_BLOCK_FALLBACK_STYLE, background: { kind: 'image', image: { source: 'media', mediaId: 'theme-rsvp' } } } },
            styled('faq', '#00AA00', 33),
        ] as InvitationSection[],
    });
    const withFeed = (sections: InvitationSection[] = []) => ({ ...target(sections), feedDocument: feedVersion() });

    it("gives each of the host's blocks the look of its counterpart there, background included", () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), withFeed([styled('top', '#111111', 10)]), new Set());
        expect(byType(next, 'feedCover').style).toMatchObject({ background: { kind: 'color', color: '#AA0000' }, paddingY: 11 });
    });

    it("gives a block whose counterpart is on a picture the page's colour instead (KAN-327)", () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), withFeed(), new Set());
        expect(byType(next, 'feedRsvp').style.background).toEqual(PAGE_BACKGROUND);
    });

    it('adds none of the feed version\'s other blocks', () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), withFeed(), new Set());
        expect(ids(next.sections)).toEqual(ids(defaultFeedLayout().sections));
    });

    it("keeps a block of a kind the feed version lacks shown, in the theme's own look (KAN-334)", () => {
        const contact = withBackground('contact', PAGE);
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, contact] };
        const next = planFeedThemeSwitch(current, withFeed([written('contact', '#222222', 'light')]), new Set());
        const kept = byType(next, 'contact');
        expect(kept.visible).toBe(true);
        expect(kept.hiddenByTheme).toBeUndefined();
        expect(kept.style).toMatchObject({ background: { kind: 'color', color: '#222222' }, textContrast: 'light' });
    });

    it('brings back a block an earlier switch hid, when the theme has its kind', () => {
        const contact = { ...withBackground('contact', PAGE), visible: false, hiddenByTheme: true } as InvitationSection;
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, contact] };
        const next = planFeedThemeSwitch(current, withFeed([styled('contact', '#222222')]), new Set());
        expect(byType(next, 'contact').visible).toBe(true);
    });

    it('keeps a block whose kind the theme has nowhere shown, in the plain look', () => {
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, withBackground('contact', PAGE)] };
        const next = planFeedThemeSwitch(current, withFeed([]), new Set());
        expect(byType(next, 'contact')).toMatchObject({ visible: true, style: FEED_BLOCK_FALLBACK_STYLE });
    });

    it("keeps the host's opening, with a feed version or without one (KAN-349)", () => {
        const current = { ...defaultFeedLayout(), overrides: { opening: 'none' } };
        expect(planFeedThemeSwitch(current, withFeed(), new Set()).overrides).toEqual({ backgroundColor: '#101820', opening: 'none' });
        expect(planFeedThemeSwitch(current, target([]), new Set()).overrides.opening).toBe('none');
    });

    it("carries the feed version's background colour", () => {
        const next = planFeedThemeSwitch(defaultFeedLayout(), withFeed(), new Set());
        expect(next.overrides.backgroundColor).toBe('#101820');
    });

    it("keeps the host's own colour, Feed mode's sections and module blocks as they are", () => {
        colors.on = true;
        const own = styled('faq', '#B5BFA6');
        const current = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, own, ...FEED_MODE_SECTIONS, MODULE_BLOCKS[0]] };
        const next = planFeedThemeSwitch(current, withFeed(), new Set());
        expect(byType(next, 'faq').style).toMatchObject({ background: { kind: 'color', color: '#B5BFA6' }, paddingY: 33 });
        expect(next.sections.slice(-4)).toEqual([...FEED_MODE_SECTIONS, MODULE_BLOCKS[0]]);
    });
});

describe('planFeedWallSwitch', () => {
    it("keeps Feed mode's sections and the module blocks", () => {
        const playlist = feedModuleSection('playlist', () => 'playlist');
        const current = themeDocument([...defaultFeedLayout().sections, playlist, ...FEED_MODE_SECTIONS]);
        const next = planFeedWallSwitch(current, wallThemeDesign(null), 'WEDDING', new Set());
        expect(next.sections.slice(-3)).toEqual(FEED_MODE_SECTIONS);
        expect(byType(next, 'feedModule')).toMatchObject({ id: 'playlist', visible: true, data: playlist.data });
    });

    it('keeps two module blocks, each with its own module, at their places', () => {
        const next = planFeedWallSwitch(themeDocument(TWO_MODULES), wallThemeDesign(null), 'WEDDING', new Set());
        expect(moduleBlocks(next)).toEqual(MODULE_BLOCKS);
        expect(ids(next.sections)).toEqual(ids(TWO_MODULES));
    });

    it('puts the feed blocks back to the plain style on the wall theme', () => {
        const onTheme = planFeedThemeSwitch(defaultFeedLayout(), target([styled('top', '#111111')]), new Set());
        const next = planFeedWallSwitch(onTheme, wallThemeDesign(null), 'WEDDING', new Set());
        expect(next.themeId).toBe(WALL_THEME_ID);
        for (const type of FEED_SECTION_TYPES) expect(byType(next, type).style).toEqual(PLAIN_FEED_STYLE);
    });

    it("keeps a Save my date block, shown, in a new block's look", () => {
        const dressCode = withBackground('dressCode', { kind: 'theme', slot: 'top' });
        const current = themeDocument([...defaultFeedLayout().sections, dressCode]);
        const next = planFeedWallSwitch(current, wallThemeDesign(null), 'WEDDING', new Set());
        const kept = byType(next, 'dressCode');
        expect(kept.id).toBe(dressCode.id);
        expect(kept.visible).toBe(true);
        expect(kept.style).toEqual(createSection('dressCode', 'WEDDING').style);
    });
});

describe('themeCardTitleLook', () => {
    it("keeps a wall card's look", () => {
        const look = themeCardTitleLook({ backgroundColor: '#EEF1E4', titleColor: '#4D5A2C', headingFont: null, titleFontFamily: null });
        expect(look.hasTitleColor).toBe(true);
        expect(look.scopeProps).toEqual({});
    });

    it("draws a Save my date card's title in the theme's font and colour", () => {
        const look = themeCardTitleLook({ backgroundColor: null, titleColor: '#9C4A5A', headingFont: null, titleFontFamily: '"Playfair Display", serif' });
        expect(look.scopeProps).toEqual({ 'data-theme-font': '' });
        expect(look.style).toMatchObject({ '--event-heading-font': '"Playfair Display", serif', '--event-title': '#9C4A5A' });
        expect(look.hasTitleColor).toBe(true);
    });

    it('has no colour without a background or a theme font', () => {
        expect(themeCardTitleLook({ backgroundColor: null, titleColor: '#9C4A5A', headingFont: null, titleFontFamily: null }).hasTitleColor).toBe(false);
    });
});
