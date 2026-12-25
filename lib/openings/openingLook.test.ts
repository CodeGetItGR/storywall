import { describe, expect, it } from 'vitest';

import type { EventThemeDto } from '@/lib/api/types';
import { contrastRatio } from '@/lib/contrast';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { wallThemeDesign } from '@/lib/feedLayout';
import { feedThemeLook } from '@/lib/feedThemeLook';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import { buildRenderContext, type MediaResolver, type ThemeSlot } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { liningOf, openingLook, type OpeningLookSource, openingPictures, pageStyle, topStyle } from '@/lib/openings/openingLook';
import { contrastOn } from '@/lib/pageTone';

const slot = (name: string) => ({ mode: 'cover' as const, mobile: { mediaId: `${name}-m` }, desktop: { mediaId: `${name}-d` }, stableRepeat: false });
const media: MediaResolver = (id) => `/${id}.webp`;
const DOCUMENT: InvitationDocument = { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] };

function cover(on: ThemeSlot | 'auto' = 'auto', data: object = {}): InvitationSection {
    const { style } = SAMPLE_SECTIONS.feedCover;
    return { ...SAMPLE_SECTIONS.feedCover, data, elements: [], style: { ...style, background: { kind: 'theme', slot: on } } };
}

function sourceOf(theme: Partial<ThemeDesign>, page: Partial<OpeningLookSource> = {}): OpeningLookSource {
    const ctx = buildRenderContext(DOCUMENT, { ...SAMPLE_THEME, ...theme }, media);
    return { ctx, backdrop: null, pageBackground: null, defaultLook: null, frame: { cover: cover() }, ...page };
}

const look = (theme: Partial<ThemeDesign>, page?: Partial<OpeningLookSource>) => openingLook(sourceOf(theme, page));

// The backdrop lib/feedPageBackdrop.ts gives a cover picture, or a tile.
const backdrop = (tiled: boolean) =>
    ({
        color: '#FBF7F2',
        image: { mobile: '/content-m.webp', desktop: '/content-d.webp' },
        tiled,
        ...(tiled
            ? { size: 'var(--smd-bg-tile-size) auto', repeat: 'repeat', position: 'center top' }
            : { size: 'cover', repeat: 'no-repeat', position: 'center' }),
    }) as OpeningLookSource['backdrop'];

const TOP_PICTURE = { backgrounds: { ...SAMPLE_THEME.backgrounds, top: slot('top') } };

// An invitation in its theme's look, its cover on the theme's top background.
function themedLook(theme: Partial<ThemeDesign>, { section = cover('top'), tone }: { section?: InvitationSection; tone?: PhotoTone } = {}) {
    const source = sourceOf({ ...TOP_PICTURE, ...theme }, { backdrop: backdrop(false), frame: { cover: section } });
    const themed = feedThemeLook(source.ctx, DOCUMENT, { cover: section, middle: [], rsvp: null }, { slotTone: { top: tone } });
    return openingLook({ ...source, ctx: { ...source.ctx, ...themed } });
}

const wall = (backgroundColor: string, titleColor: string | null = null) =>
    look(wallThemeDesign({ presetKey: '', backgroundColor, illustrationUrl: '', titleColor, headingFont: null } satisfies EventThemeDto));

const WEDDING = { primary: '#b89c75', secondary: '#efe7ec', text: '#92763a', buttonBg: '#93794d' };

describe('openingLook', () => {
    it("mixes the paper and the seal from the theme's colours", () => {
        const { paper, seal, line } = look({ colors: WEDDING });
        expect(line).toBe('#b89c75');
        expect(paper).toBe('#ECE4DA');
        expect(seal).toBe('#8B6C44');
    });

    it('takes the line colour for the seal without a button colour', () => {
        const { buttonBg: _none, ...colors } = WEDDING;
        expect(look({ colors }).seal).toBe('#AB8B67');
    });

    // Every look the app draws by itself, and three that start out hard to read.
    it.each([
        ...Object.values(DEFAULT_LOOKS).map(({ theme }) => theme.colors),
        WEDDING,
        { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
        { primary: '#fff', secondary: '#ffffff', text: '#ffffff' },
    ])('writes on the paper in a colour that reads: $text on $primary', (colors) => {
        const { ink, paper } = look({ colors });
        expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
    });

    it('draws on the page the invitation has', () => {
        expect(pageStyle(look({}, { pageBackground: '#112233' }), false)).toEqual({ background: '#112233' });
        expect(pageStyle(look({}, { defaultLook: DEFAULT_LOOKS.wedding }), false).background).toContain('linear-gradient');
        expect(look({}, { defaultLook: DEFAULT_LOOKS.wedding }).page.color).toBe('#FFFFFF');
        expect(pageStyle(look({}, { backdrop: backdrop(false) }), true)).toMatchObject({
            backgroundColor: '#FBF7F2',
            backgroundImage: 'url("/content-d.webp")',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
        });
    });

    it("draws a tile at the page's own size", () => {
        const tiled = look({}, { backdrop: backdrop(true) });
        const tile = { backgroundSize: 'var(--smd-bg-tile-size) auto', backgroundRepeat: 'repeat' };
        expect(pageStyle(tiled, false)).toMatchObject({ ...tile, '--smd-bg-tile-size': '390px' });
        expect(pageStyle(tiled, true)).toMatchObject({ ...tile, '--smd-bg-tile-size': '720px' });
        // A tile would be blown up in the lining.
        expect(liningOf(tiled, true)).toBeNull();
        expect(liningOf(look({}, { backdrop: backdrop(false) }), true)).toBe('/content-d.webp');
    });

    it("has the theme's top picture where the page draws it, and lists the pictures to wait for", () => {
        const themed = themedLook({});
        expect(topStyle(themed, false)).toMatchObject({ backgroundColor: '#FBF7F2', backgroundImage: 'url("/top-m.webp")', backgroundSize: 'cover' });
        expect(topStyle(themed, true).backgroundImage).toBe('url("/top-d.webp")');
        expect(openingPictures(themed, false)).toEqual(['/content-m.webp', '/top-m.webp']);
    });

    it('repeats a top picture made to repeat', () => {
        const top = { ...slot('top'), stableRepeat: true };
        const themed = themedLook({ backgrounds: { ...SAMPLE_THEME.backgrounds, top } });
        expect(topStyle(themed, false)).toMatchObject({ backgroundSize: '100% auto', backgroundRepeat: 'repeat-y' });
    });

    it("has the cover's own colour in place of a picture", () => {
        const { style } = SAMPLE_SECTIONS.feedCover;
        const section: InvitationSection = { ...cover(), style: { ...style, background: { kind: 'color', color: '#ddeeff' } } };
        const themed = themedLook({}, { section });
        expect(topStyle(themed, false)).toEqual({ background: '#ddeeff' });
        expect(openingPictures(themed, false)).toEqual(['/content-m.webp']);
    });

    // An older event, whose sections all show the page.
    it.each<[string, Partial<OpeningLookSource>, string[]]>([
        ['the page has the theme behind all of it', { backdrop: backdrop(false) }, ['/content-m.webp']],
        ['the page has a colour', { pageBackground: '#112233' }, []],
    ])('leaves the top picture out where %s', (_when, page, pictures) => {
        const plain = look(TOP_PICTURE, page);
        expect(plain.top).toBeNull();
        expect(topStyle(plain, false)).toEqual(pageStyle(plain, false));
        expect(openingPictures(plain, false)).toEqual(pictures);
    });

    it('keeps the default look on its page', () => {
        const { ctx, ...source } = sourceOf(DEFAULT_LOOKS.wedding.theme, { defaultLook: DEFAULT_LOOKS.wedding });
        const plain = openingLook({ ...source, ctx: { ...ctx, themeLook: { autoSlots: new Map(), slotText: {}, isDefault: true } } });
        expect(plain.top).toBeNull();
        expect(topStyle(plain, false)).toEqual(pageStyle(plain, false));
    });

    describe('the title', () => {
        const MIDDLING: PhotoTone = { mean: 0.55, dark: 0.45, light: 0.65 };

        it("reads on the top picture, whatever the theme's own colour", () => {
            expect(contrastOn(MIDDLING, WEDDING.text)).toBeLessThan(4.5);
            const { text } = themedLook({ colors: WEDDING }, { tone: MIDDLING });
            expect(contrastOn(MIDDLING, text)).toBeGreaterThanOrEqual(4.5);
        });

        it("has the cover title's own colour where that reads", () => {
            const section = cover('top', { titleStyle: { color: '#3a2b10' } });
            expect(themedLook({ colors: WEDDING }, { tone: MIDDLING, section }).text).toBe('#3a2b10');
        });

        it("has the cover title's own font, or the theme's", () => {
            expect(themedLook({}, { section: cover('top', { titleStyle: { font: 'Caveat,cursive' } }) }).titleFont).toBe('Caveat,cursive');
            expect(themedLook({}, { section: cover('top', { titleStyle: { font: 'inherit' } }) }).titleFont).toBe('Georgia,serif');
            expect(themedLook({}).titleFont).toBe('Georgia,serif');
        });
    });

    describe('on a wall theme', () => {
        it("lies on the theme's page colour", () => {
            expect(pageStyle(wall('#DDE8D5'), false)).toEqual({ background: '#dde8d5' });
        });

        it("draws its lines in the theme's title colour", () => {
            expect(wall('#DDE8D5', '#9C4A5A').line).toBe('#9c4a5a');
        });

        it('has gold on white, or a shade of the page, where the theme names no colour', () => {
            expect(wall('#FFFFFF').line).toBe('#b89c75');
            const { line, ink, paper } = wall('#DDE8D5');
            expect(line).toBe('#999E8D');
            expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
        });
    });
});
