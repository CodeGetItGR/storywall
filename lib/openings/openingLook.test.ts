import { describe, expect, it } from 'vitest';

import type { EventThemeDto } from '@/lib/api/types';
import { contrastRatio } from '@/lib/contrast';
import { DEFAULT_LOOKS, type DefaultLook } from '@/lib/defaultLook';
import { WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { defaultThemeLook, feedThemeLook } from '@/lib/feedThemeLook';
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

// Widths of the screen, in pixels.
const PHONE = 390;
const COMPUTER = 1440;

function cover(on: ThemeSlot | 'auto' = 'auto', data: object = {}): InvitationSection {
    const { style } = SAMPLE_SECTIONS.feedCover;
    return { ...SAMPLE_SECTIONS.feedCover, data, elements: [], style: { ...style, background: { kind: 'theme', slot: on } } };
}

function sourceOf(theme: Partial<ThemeDesign>, page: Partial<OpeningLookSource> = {}): OpeningLookSource {
    const ctx = buildRenderContext(DOCUMENT, { ...SAMPLE_THEME, ...theme }, media);
    return { ctx, themeId: DOCUMENT.themeId, backdrop: null, pageBackground: null, defaultLook: null, frame: { cover: cover() }, ...page };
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

// An invitation on one of the app's own themes. pageColor: the host's own colour for the page.
function wall(backgroundColor: string, titleColor: string | null = null, pageColor?: string, headingFont: EventThemeDto['headingFont'] = null) {
    const theme: EventThemeDto = { presetKey: '', backgroundColor, illustrationUrl: '', titleColor, headingFont };
    const document = { ...DOCUMENT, themeId: WALL_THEME_ID, overrides: { backgroundColor: pageColor } };
    const ctx = buildRenderContext(document, wallThemeDesign(theme), media);
    return look({}, { ctx, themeId: WALL_THEME_ID, pageBackground: pageColor ?? null });
}

// A new event's invitation before the host picks a theme.
function onDefaultLook(defaultLook: DefaultLook) {
    const plain = buildRenderContext({ ...DOCUMENT, themeId: WALL_THEME_ID }, defaultLook.theme, media);
    const ctx = { ...plain, ...defaultThemeLook(plain, DOCUMENT, { cover: cover(), middle: [], rsvp: null }) };
    return look({}, { ctx, themeId: WALL_THEME_ID, defaultLook });
}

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
        const { ink, paper, glassInk } = look({ colors });
        expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
        // Frosted glass over a black page.
        expect(contrastRatio(glassInk, '#8C8C8C')).toBeGreaterThanOrEqual(3);
    });

    it("writes on the page's own background in a colour that reads", () => {
        const tone: PhotoTone = { mean: 0.12, dark: 0.11, light: 0.15 };
        const onPicture = look({ colors: WEDDING }, { backdrop: { ...backdrop(false)!, pictureTone: tone } });
        expect(contrastOn(tone, onPicture.pageInk)).toBeGreaterThanOrEqual(4.5);
        const onColor = look({ colors: WEDDING }, { pageBackground: '#112233' });
        expect(contrastRatio(onColor.pageInk, '#112233')).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(wall('#112233').pageInk, '#112233')).toBeGreaterThanOrEqual(4.5);
        // A picture nobody has measured, and a plain white page.
        const unmeasured = look({ colors: WEDDING }, { backdrop: backdrop(false) });
        expect(unmeasured.pageInk).toBe(unmeasured.ink);
        const white = wall('#FFFFFF');
        expect(white.pageInk).toBe(white.ink);
    });

    it.each<[string, PhotoTone | null]>([
        ['a dark picture', { mean: 0.12, dark: 0.11, light: 0.15 }],
        ['a picture too varied for any colour', { mean: 0.5, dark: 0.05, light: 0.9 }],
        ['a picture nobody has measured', null],
    ])('puts a glow that reads behind the title on %s', (_picture, pictureTone) => {
        const { pageInk, pageGlow } = look({ colors: WEDDING }, { backdrop: { ...backdrop(false)!, pictureTone } });
        expect(contrastRatio(pageInk, pageGlow!)).toBeGreaterThanOrEqual(4.5);
    });

    // A theme can hold a colour the maths can't read, and a backdrop takes it as it is.
    it.each(['#fff', 'transparent'])('reads on a %s page without a picture', (color) => {
        const bare = { ...backdrop(false)!, image: null, color };
        const { page, pageInk } = look({ colors: WEDDING }, { backdrop: bare });
        expect(page.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contrastRatio(pageInk, page.color)).toBeGreaterThanOrEqual(4.5);
    });

    it('has no glow on a plain colour', () => {
        expect(look({ colors: WEDDING }, { pageBackground: '#112233' }).pageGlow).toBeNull();
        expect(wall('#FFFFFF').pageGlow).toBeNull();
    });

    it('draws on the page the invitation has', () => {
        expect(pageStyle(look({}, { pageBackground: '#112233' }), PHONE)).toEqual({ background: '#112233' });
        expect(pageStyle(look({}, { defaultLook: DEFAULT_LOOKS.wedding }), PHONE).background).toContain('linear-gradient');
        expect(look({}, { defaultLook: DEFAULT_LOOKS.wedding }).page.color).toBe('#FFFFFF');
        expect(pageStyle(look({}, { backdrop: backdrop(false) }), COMPUTER)).toMatchObject({
            backgroundColor: '#fbf7f2',
            backgroundImage: 'url("/content-d.webp")',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
        });
    });

    it("draws a tile at the page's own size", () => {
        const tiled = look({}, { backdrop: backdrop(true) });
        const tile = { backgroundSize: 'var(--smd-bg-tile-size) auto', backgroundRepeat: 'repeat' };
        expect(pageStyle(tiled, PHONE)).toMatchObject({ ...tile, '--smd-bg-tile-size': '390px' });
        expect(pageStyle(tiled, COMPUTER)).toMatchObject({ ...tile, '--smd-bg-tile-size': '720px' });
        // A tile would be blown up in the lining.
        expect(liningOf(tiled, COMPUTER)).toBeNull();
        expect(liningOf(look({}, { backdrop: backdrop(false) }), COMPUTER)).toBe('/content-d.webp');
    });

    it("has the theme's top picture where the page draws it, and lists the pictures to wait for", () => {
        const themed = themedLook({});
        expect(topStyle(themed, PHONE)).toMatchObject({ backgroundColor: '#fbf7f2', backgroundImage: 'url("/top-m.webp")', backgroundSize: 'cover' });
        expect(topStyle(themed, COMPUTER).backgroundImage).toBe('url("/top-d.webp")');
        expect(openingPictures(themed, PHONE)).toEqual(['/content-m.webp', '/top-m.webp']);
    });

    it('repeats a top picture made to repeat', () => {
        const top = { ...slot('top'), stableRepeat: true };
        const themed = themedLook({ backgrounds: { ...SAMPLE_THEME.backgrounds, top } });
        expect(topStyle(themed, PHONE)).toMatchObject({ backgroundSize: '100% auto', backgroundRepeat: 'repeat-y' });
    });

    it("has the cover's own colour in place of a picture", () => {
        const { style } = SAMPLE_SECTIONS.feedCover;
        const section: InvitationSection = { ...cover(), style: { ...style, background: { kind: 'color', color: '#ddeeff' } } };
        const themed = themedLook({}, { section });
        expect(topStyle(themed, PHONE)).toEqual({ background: '#ddeeff' });
        expect(openingPictures(themed, PHONE)).toEqual(['/content-m.webp']);
    });

    // An older event, whose sections all show the page.
    it.each<[string, Partial<OpeningLookSource>, string[]]>([
        ['the page has the theme behind all of it', { backdrop: backdrop(false) }, ['/content-m.webp']],
        ['the page has a colour', { pageBackground: '#112233' }, []],
    ])('leaves the top picture out where %s', (_when, page, pictures) => {
        const plain = look(TOP_PICTURE, page);
        expect(plain.top).toBeNull();
        expect(topStyle(plain, PHONE)).toEqual(pageStyle(plain, PHONE));
        expect(openingPictures(plain, PHONE)).toEqual(pictures);
    });

    it('keeps the default look on its page', () => {
        const plain = onDefaultLook(DEFAULT_LOOKS.wedding);
        expect(plain.top).toBeNull();
        expect(topStyle(plain, PHONE)).toEqual(pageStyle(plain, PHONE));
    });

    // The page goes by the width alone, so a tablet held upright has the computer's.
    it.each([
        [820, 'd', '720px'],
        [760, 'd', '720px'],
        [759, 'm', '390px'],
    ])('has the pictures the page has on a screen %i wide', (width, size, tile) => {
        const themed = themedLook({});
        expect(pageStyle(themed, width).backgroundImage).toBe(`url("/content-${size}.webp")`);
        expect(topStyle(themed, width).backgroundImage).toBe(`url("/top-${size}.webp")`);
        expect(liningOf(themed, width)).toBe(`/content-${size}.webp`);
        expect(pageStyle(look({}, { backdrop: backdrop(true) }), width)).toMatchObject({ '--smd-bg-tile-size': tile });
    });

    it.each([PHONE, 759, 820, COMPUTER])('waits for exactly the pictures it draws on a screen %i wide', (width) => {
        const themed = themedLook({});
        const drawn = [pageStyle(themed, width), topStyle(themed, width)].map((style) => /url\("(.+)"\)/.exec(String(style.backgroundImage))?.[1]);
        expect(new Set(openingPictures(themed, width))).toEqual(new Set([...drawn, liningOf(themed, width)]));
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

        it("has a wall theme's title colour, as on the page", () => {
            expect(wall('#FFFFFF', '#7A1F3D').text).toBe('#7A1F3D');
        });

        // The app's own themes may have a title from 3:1 up, and the page always draws it.
        it("keeps a wall theme's softer title colour on the theme's own background", () => {
            expect(contrastRatio('#D9694F', '#FFFFFF')).toBeGreaterThan(3);
            expect(contrastRatio('#D9694F', '#FFFFFF')).toBeLessThan(4.5);
            expect(wall('#FFFFFF', '#D9694F').text).toBe('#D9694F');
        });

        it.each([
            ['#7A1F3D', '#112233'],
            ['#D9694F', '#FAF5F0'],
        ])("reads on the host's own page colour where the wall theme's %s doesn't", (titleColor, pageColor) => {
            expect(contrastRatio(titleColor, pageColor)).toBeLessThan(4.5);
            expect(contrastRatio(wall('#FFFFFF', titleColor, pageColor).text, pageColor)).toBeGreaterThanOrEqual(4.5);
        });

        it("keeps a wall theme's title colour that reads on the host's own page colour", () => {
            expect(wall('#FFFFFF', '#7A1F3D', '#FAF5F0').text).toBe('#7A1F3D');
        });

        // Line colours that would read on the page.
        it('is never the line colour of another theme', () => {
            const colors = { ...WEDDING, primary: '#7A1F3D' };
            expect(look({ colors }, { backdrop: backdrop(false) }).text).toBe(WEDDING.text);
            const { theme } = DEFAULT_LOOKS.wedding;
            expect(onDefaultLook({ ...DEFAULT_LOOKS.wedding, theme: { ...theme, colors: { ...theme.colors, primary: '#7A1F3D' } } }).text).toBe(
                theme.colors.text,
            );
        });
    });

    describe('on a wall theme', () => {
        it("writes the title in the page's font where the theme has none", () => {
            expect(wall('#DDE8D5').titleFont).toBe('var(--font-alegreya)');
            // Only the title: the rest is in the app's font, as on the page.
            expect(wall('#DDE8D5').bodyFont).toBe('var(--font-sans)');
        });

        it("keeps a theme's own heading font", () => {
            const font = { key: 'lora', url: '/api/theme-fonts/lora/1.woff2', fallback: 'serif' } as const;
            expect(wall('#DDE8D5', null, undefined, font).titleFont).toBe('"theme-lora", serif');
        });

        it("lies on the theme's page colour", () => {
            expect(pageStyle(wall('#DDE8D5'), PHONE)).toEqual({ background: '#dde8d5' });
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
