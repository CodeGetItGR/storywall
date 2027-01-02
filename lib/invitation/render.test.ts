import { afterEach, describe, expect, it, vi } from 'vitest';

import { INK_COLOR } from '@/lib/contrast';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import type { InvitationElement } from '@/lib/invitation/elements';
import { themeWithHostTypography } from '@/lib/invitation/hostTypography';
import {
    buildRenderContext,
    customSectionLayout,
    isDarkColor,
    onPageBackdrop,
    resolveFont,
    sectionBackground,
    sectionBackgroundPhotos,
    sectionPhotoTint,
    sectionShell,
    sectionTextContrast,
    sectionTextCtx,
    textStyleCss,
    themeAssetName,
    themeCssVars,
} from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { contrastOn } from '@/lib/pageTone';

// The sheet's colour controls are off for now (lib/feedColorControls.ts); these tests keep the feature working for later.
const colors = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/feedColorControls', () => ({
    get FEED_SECTION_COLORS() {
        return colors.on;
    },
}));

afterEach(() => {
    colors.on = true;
});

const media = (id: string) => `https://cdn.test/${id}`;
const ctx = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, media);
const blank = SAMPLE_SECTIONS.blank;

function withTheme(theme: Partial<ThemeDesign>) {
    return buildRenderContext(SAMPLE_DOCUMENT, { ...SAMPLE_THEME, ...theme }, media);
}

describe('buildRenderContext', () => {
    it('uses the theme fonts and text colour', () => {
        expect(ctx.titleFont).toBe('Georgia,serif');
        expect(ctx.textColor).toBe('#2f2b2d');
        expect(ctx.presetMode).toBe(false);
    });

    it('takes the event date from the first date section, even when hidden', () => {
        expect(ctx.eventIso).toBe('2026-07-12T18:00');
        const hidden = { ...SAMPLE_SECTIONS.date, visible: false };
        expect(buildRenderContext({ ...SAMPLE_DOCUMENT, sections: [hidden] }, SAMPLE_THEME, media).eventIso).toBe('2026-07-12T18:00');
        expect(buildRenderContext({ ...SAMPLE_DOCUMENT, sections: [blank] }, SAMPLE_THEME, media).eventIso).toBeUndefined();
    });

    it('takes its fixed labels from the date section language', () => {
        expect(ctx.labels.countdownDays).toBe('ΜΕΡΕΣ');
        const english = { ...SAMPLE_SECTIONS.date, data: { ...SAMPLE_SECTIONS.date.data, displayLanguage: 'en' as const } };
        expect(buildRenderContext({ ...SAMPLE_DOCUMENT, sections: [english] }, SAMPLE_THEME, media).labels.countdownDays).toBe('DAYS');
    });

    it("takes a host's pairing from the theme it is merged into, keeping fonts set on single texts", () => {
        const preset = { id: 'p1', name: 'Classic', titleFont: 'Cinzel', bodyFont: 'Lora', buttonFont: null };
        const paired = buildRenderContext(SAMPLE_DOCUMENT, themeWithHostTypography(SAMPLE_THEME, preset), media);
        expect(paired).toMatchObject({ titleFont: 'Cinzel', bodyFont: 'Lora', presetMode: true });
        expect(resolveFont(undefined, 'body', paired)).toBe('var(--body-font)');
        expect(resolveFont('Arial', 'body', paired)).toBe('Arial');
    });
});

describe('sectionBackground', () => {
    it('uses the top background for the top section', () => {
        const { style, hasThemeImage } = sectionBackground(SAMPLE_SECTIONS.top, 3, ctx);
        expect(hasThemeImage).toBe(true);
        expect(style).toMatchObject({
            '--smd-bg-desktop': 'url("https://cdn.test/m-top")',
            '--smd-bg-mobile': 'url("https://cdn.test/m-top-mobile")',
            backgroundSize: 'cover',
        });
    });

    it('alternates top and content by position, repeating a stable content background', () => {
        expect(sectionBackground(blank, 2, ctx).style).toMatchObject({ '--smd-bg-desktop': 'url("https://cdn.test/m-top")' });
        expect(sectionBackground(blank, 1, ctx).style).toMatchObject({
            '--smd-bg-desktop': 'url("https://cdn.test/m-content")',
            backgroundSize: '100% auto',
            backgroundRepeat: 'repeat-y',
        });
    });

    it('falls back to white and the secondary colour without theme images', () => {
        const plain = withTheme({
            backgrounds: {
                top: { mode: 'cover', stableRepeat: false },
                content: { mode: 'cover', stableRepeat: false },
                extra: { mode: 'cover', stableRepeat: false },
            },
        });
        expect(sectionBackground(blank, 0, plain)).toEqual({ style: { background: '#ffffff' }, hasThemeImage: false });
        expect(sectionBackground(blank, 1, plain).style).toEqual({ background: '#efe7ec' });
    });

    it('uses a solid colour the section picked', () => {
        const section = { ...blank, style: { ...blank.style, background: { kind: 'color' as const, color: '#123456' } } };
        expect(sectionBackground(section, 0, ctx).style).toEqual({ background: '#123456' });
    });
});

describe('text contrast', () => {
    const dark = { ...blank, style: { ...blank.style, background: { kind: 'color' as const, color: '#2f2b2d' } } };

    it('detects dark colours', () => {
        expect(isDarkColor('#2f2b2d')).toBe(true);
        expect(isDarkColor('#efe7ec')).toBe(false);
        expect(isDarkColor('transparent')).toBe(false);
    });

    it('switches to light text on a dark solid background only when the theme allows it', () => {
        expect(sectionTextContrast(dark, 0, ctx)).toBe('normal');
        expect(sectionTextContrast(dark, 0, withTheme({ autoTextContrast: true }))).toBe('light');
    });

    it('keeps the host choice over the automatic one', () => {
        const base = { ...dark, style: { ...dark.style, textContrast: 'base' as const } };
        expect(sectionTextContrast(base, 0, withTheme({ autoTextContrast: true }))).toBe('base');
    });

    it('marks light sections and sets their text colour', () => {
        const shell = sectionShell(dark, 0, withTheme({ autoTextContrast: true }));
        expect(shell.className).toBe('section wedart-text-contrast-light');
        expect(shell.style).toMatchObject({ color: '#ffffff', '--site-text': '#ffffff' });
    });
});

describe('sectionShell', () => {
    it('keeps the saved height and padding only where they are part of the composition', () => {
        const saved = { minHeight: 300, paddingY: 20 };
        const footer = { ...SAMPLE_SECTIONS.footer, style: { ...SAMPLE_SECTIONS.footer.style, ...saved } };
        expect(sectionShell(footer, 0, ctx).style).toMatchObject({ minHeight: '300px', paddingTop: '20px', paddingBottom: '20px' });

        const style = sectionShell({ ...blank, style: { ...blank.style, ...saved } }, 0, ctx).style;
        expect(style.minHeight).toBeUndefined();
        expect(style.paddingTop).toBeUndefined();
    });

    it('keeps every saved height on the feed (KAN-340)', () => {
        const saved = { minHeight: 300, paddingY: 20 };
        const style = sectionShell({ ...blank, style: { ...blank.style, ...saved } }, 0, { ...ctx, savedHeights: true }).style;
        expect(style).toMatchObject({ minHeight: '300px', paddingTop: '20px', paddingBottom: '20px' });
    });

    it("leaves out the height a theme switch gave the feed's cover, which has no height bar", () => {
        const cover = defaultFeedLayout().sections.find((section) => section.type === 'feedCover') as InvitationSection;
        const style = sectionShell({ ...cover, style: { ...cover.style, minHeight: 740, paddingY: 20 } }, 0, { ...ctx, savedHeights: true }).style;
        expect(style.minHeight).toBeUndefined();
        expect(style.paddingTop).toBeUndefined();
    });

    it('names footers and theme backgrounds', () => {
        // The sample section above the footer has art on its bottom edge.
        expect(sectionShell(SAMPLE_SECTIONS.footer, 0, ctx).className).toBe('section footer wedart-transition-adjacent');
        // The sample top section has falling petals.
        expect(sectionShell(SAMPLE_SECTIONS.top, 0, ctx).className).toBe('section has-theme-bg wedart-bg-effect-active');
    });
});

describe('textStyleCss', () => {
    it('gives added text 18px above and nothing below', () => {
        const css = textStyleCss({ size: 20 }, { role: 'body', contrast: 'normal', defaultMarginTop: 18 }, ctx);
        expect(css).toMatchObject({ fontFamily: 'inherit', fontSize: '20px', marginTop: '18px', marginBottom: 0, textAlign: 'center' });
    });

    it('lets a host turn italic off where the field is italic by default', () => {
        const role = { role: 'body', contrast: 'normal' } as const;
        expect(textStyleCss({ italic: false }, role, ctx).fontStyle).toBe('normal');
        expect(textStyleCss({ italic: true }, role, ctx).fontStyle).toBe('italic');
        expect(textStyleCss({}, role, ctx).fontStyle).toBeUndefined();
    });

    it('leaves section fields without margins unless set', () => {
        const css = textStyleCss({ align: 'left' }, { role: 'title', contrast: 'normal' }, ctx);
        expect(css).toMatchObject({ textAlign: 'left', marginLeft: 0, marginRight: 'auto' });
        expect(css.marginTop).toBeUndefined();
    });

    it('uses the preset font when the theme has a preset', () => {
        const preset = withTheme({ typographyPresetId: 'p1' });
        expect(resolveFont(undefined, 'title', preset)).toBe('var(--title-font)');
        expect(resolveFont('Cinzel', 'title', preset)).toBe('Cinzel');
    });
});

describe('customSectionLayout', () => {
    const text = (id: string, fullWidth = false): InvitationElement => ({ id, kind: 'text', role: 'paragraph', text: id, style: {}, fullWidth });

    it('stacks everything without a column break', () => {
        expect(customSectionLayout([text('a'), text('b')])).toEqual({ columns: false, items: [text('a'), text('b')] });
    });

    it('splits around the break and lifts full-width text above', () => {
        const layout = customSectionLayout([text('head', true), text('a'), { id: 'br', kind: 'columnBreak' }, text('b')]);
        expect(layout).toEqual({ columns: true, fullWidth: [text('head', true)], left: [text('a')], right: [text('b')] });
    });
});

describe('themeAssetName', () => {
    it('names theme elements and nothing else', () => {
        expect(themeAssetName({ source: 'theme', assetId: 'el-leaf' }, ctx)).toBe('Φύλλο');
        expect(themeAssetName({ source: 'media', mediaId: 'm-1' }, ctx)).toBeUndefined();
    });
});

describe('the feed background colour', () => {
    const base = defaultFeedLayout();
    const photo = {
        ...(SAMPLE_SECTIONS.dressCode as InvitationSection),
        style: { ...SAMPLE_SECTIONS.dressCode.style, background: { kind: 'image', image: { source: 'media', mediaId: 'm-1' } } },
    } as InvitationSection;
    const document = (backgroundColor?: string) => ({
        ...base,
        overrides: backgroundColor ? { backgroundColor } : {},
        sections: [...base.sections, photo],
    });
    const photoUrl = () => 'https://media.example/photo.webp';

    it('is every section background, photos included', () => {
        const feed = buildRenderContext(document('#F5E6D3'), wallThemeDesign(null), photoUrl);
        expect(sectionBackground(base.sections[0], 0, feed).style.background).toBe('#F5E6D3');
        expect(sectionBackground(photo, 4, feed).style.background).toBe('#F5E6D3');
        expect(sectionBackgroundPhotos(photo, 4, feed)).toBeUndefined();
    });

    it('is drawn as picked, with text that reads on it', () => {
        const feed = buildRenderContext(document('#000000'), wallThemeDesign(null), photoUrl);
        expect(feed.backgroundColor).toBe('#000000');
        expect(feed.textColor).toBe('#FFFFFF');
        const wall = wallThemeDesign(null);
        expect(buildRenderContext(document('#FF7A59'), wall, photoUrl).textColor).toBe(wall.colors.text);
    });

    it('falls back to ink for a theme text colour that cannot be read on it', () => {
        const light = { ...wallThemeDesign(null), colors: { ...wallThemeDesign(null).colors, text: '#FFFFFF' } };
        expect(buildRenderContext(document('#F5E6D3'), light, photoUrl).textColor).toBe(INK_COLOR);
        expect(buildRenderContext(document(), light, photoUrl).textColor).toBe('#FFFFFF');
    });

    it('decides the automatic text contrast, not the section colour', () => {
        const dark = {
            ...base.sections[0],
            style: { ...base.sections[0].style, textContrast: 'auto', background: { kind: 'color', color: '#000000' } },
        } as InvitationSection;
        const feed = buildRenderContext(document('#F5E6D3'), wallThemeDesign(null), photoUrl);
        expect(sectionTextContrast(dark, 0, feed)).toBe('normal');
        expect(sectionTextContrast(dark, 0, buildRenderContext(document(), wallThemeDesign(null), photoUrl))).toBe('light');
    });

    it('changes nothing without one', () => {
        const feed = buildRenderContext(document(), wallThemeDesign(null), photoUrl);
        expect(feed.backgroundColor).toBeUndefined();
        expect(sectionBackgroundPhotos(photo, 4, feed)).toEqual({
            desktop: 'https://media.example/photo.webp',
            mobile: 'https://media.example/photo.webp',
        });
    });
});

describe('a feed page that draws the theme background itself', () => {
    const auto = {
        ...(SAMPLE_SECTIONS.dressCode as InvitationSection),
        style: { ...SAMPLE_SECTIONS.dressCode.style, background: { kind: 'theme', slot: 'auto' } },
    } as InvitationSection;
    const pickedTop = { ...auto, style: { ...auto.style, background: { kind: 'theme', slot: 'top' } } } as InvitationSection;
    const coloured = { ...auto, style: { ...auto.style, background: { kind: 'color', color: '#112233' } } } as InvitationSection;
    const photo = { ...auto, style: { ...auto.style, background: { kind: 'image', image: { source: 'media', mediaId: 'm-own' } } } } as InvitationSection;
    const page = { ...ctx, pageBackdrop: true };
    const transparent = { style: { background: 'transparent' }, hasThemeImage: false };

    it('draws a section left on auto transparent, at every position', () => {
        expect(sectionBackground(auto, 1, page)).toEqual(transparent);
        expect(sectionBackground(auto, 2, page)).toEqual(transparent);
    });

    it('draws every section transparent, whatever background it has stored', () => {
        for (const section of [pickedTop, coloured, photo]) expect(sectionBackground(section, 1, page)).toEqual(transparent);
    });

    it("has no photo behind any section, so no photo tint, whatever the section stored (KAN-327)", () => {
        for (const section of [auto, pickedTop, coloured, photo]) {
            expect(sectionBackgroundPhotos(section, 2, page)).toBeUndefined();
            expect(sectionPhotoTint({ ...section, style: { ...section.style, textContrast: 'auto' } }, 2, page)).toBeUndefined();
        }
    });

    it('gives the text a colour that reads on the page colour when the content slot has no image', () => {
        const plain = {
            ...SAMPLE_THEME,
            autoTextContrast: true,
            backgrounds: { ...SAMPLE_THEME.backgrounds, content: { mode: 'cover', stableRepeat: false } },
        } as ThemeDesign;
        const dark = buildRenderContext(SAMPLE_DOCUMENT, { ...plain, colors: { ...plain.colors, secondary: '#111111' } }, media);
        const darkPage = onPageBackdrop(dark, '#111111');
        expect(sectionTextContrast(auto, 2, darkPage)).toBe('normal');
        expect(sectionShell(auto, 2, darkPage).style.color).toBe('#FFFFFF');
    });

    it('changes nothing without it', () => {
        expect(sectionBackground(auto, 2, ctx).hasThemeImage).toBe(true);
        expect(sectionBackground(pickedTop, 1, ctx).hasThemeImage).toBe(true);
        expect(sectionBackground(coloured, 1, ctx).style.background).toBe('#112233');
    });
});

describe("a feed section's own background", () => {
    const feedLook = { ...ctx, ownBackgrounds: true, pageBackdrop: true };
    const withBackground = (background: InvitationSection['style']['background'], section: InvitationSection = blank) =>
        ({ ...section, style: { ...section.style, background, textContrast: 'auto' } }) as InvitationSection;
    const photo = withBackground({ kind: 'image', image: { source: 'media', mediaId: 'mine' } });

    it('is not drawn while the colour controls are off: the section shows the page (KAN-329)', () => {
        colors.on = false;
        const coloured = withBackground({ kind: 'color', color: '#B5BFA6' });
        expect(sectionBackground(coloured, 0, feedLook).style).toEqual({ background: 'transparent' });
        expect(sectionBackground(coloured, 0, { ...feedLook, pageBackdrop: false, backgroundColor: '#FFEEDD' }).style).toEqual({ background: '#FFEEDD' });
    });

    it('is a colour drawn over the page, the backdrop and the feed colour', () => {
        const coloured = withBackground({ kind: 'color', color: '#B5BFA6' });
        for (const look of [feedLook, { ...feedLook, pageBackdrop: false, backgroundColor: '#FFEEDD' }]) {
            expect(sectionBackground(coloured, 0, look).style).toEqual({ background: '#b5bfa6' });
            expect(sectionBackgroundPhotos(coloured, 0, look)).toBeUndefined();
        }
    });

    it('never draws a photo saved before KAN-327: the section shows the colour behind it', () => {
        expect(sectionBackground(photo, 0, feedLook).style).toEqual({ background: 'transparent' });
        expect(sectionBackground(photo, 0, { ...feedLook, pageBackdrop: false, backgroundColor: '#FFEEDD' }).style).toEqual({ background: '#FFEEDD' });
        // The wall theme's page: the section takes the colour it would have without the photo.
        const onWall = { ...buildRenderContext(SAMPLE_DOCUMENT, wallThemeDesign(null), media), ownBackgrounds: true };
        const plain = withBackground({ kind: 'theme', slot: 'auto' });
        expect(sectionBackground(photo, 1, onWall)).toEqual(sectionBackground(plain, 1, onWall));
        expect(sectionBackground(photo, 1, onWall).style).not.toHaveProperty('backgroundImage');
        for (const look of [feedLook, onWall]) {
            expect(sectionBackgroundPhotos(photo, 0, look)).toBeUndefined();
            expect(sectionPhotoTint(photo, 0, look)).toBeUndefined();
        }
    });

    it("never draws a theme's picture behind a section on the feed", () => {
        const onTheme = { ...buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, media), ownBackgrounds: true };
        const top = withBackground({ kind: 'theme', slot: 'top' });
        expect(sectionBackground(top, 0, onTheme).hasThemeImage).toBe(false);
        expect(sectionBackground(top, 0, onTheme).style).not.toHaveProperty('--smd-bg-desktop');
    });

    it('is drawn as picked, and its text reads on it', () => {
        const navy = withBackground({ kind: 'color', color: '#1B2A4A' });
        const { style, contrast } = sectionShell(navy, 0, feedLook);
        expect(style.background).toBe('#1b2a4a');
        expect(style.color).toBe('#FFFFFF');
        expect(contrast).toBe('normal');
    });

    it('is for Save my date sections only, and only where the feed asks', () => {
        const cover = withBackground({ kind: 'color', color: '#B5BFA6' }, defaultFeedLayout().sections[0]);
        expect(sectionBackground(cover, 0, feedLook).style).toEqual({ background: 'transparent' });
        const coloured = withBackground({ kind: 'color', color: '#B5BFA6' });
        expect(sectionBackground(coloured, 0, { ...feedLook, ownBackgrounds: undefined }).style).toEqual({ background: 'transparent' });
    });
});

describe('the text on a feed page', () => {
    const own = (color: string) =>
        ({ ...blank, style: { ...blank.style, background: { kind: 'color', color }, textContrast: 'auto' } }) as InvitationSection;
    const shown = { ...blank, style: { ...blank.style, background: { kind: 'theme', slot: 'auto' }, textContrast: 'auto' } } as InvitationSection;
    const dark = '#111111';
    const onDark = { ...onPageBackdrop(ctx, dark), ownBackgrounds: true };

    it('is white on a dark colour, with no photo tint', () => {
        const shell = sectionShell(shown, 0, onDark);
        expect(shell.style.color).toBe('#FFFFFF');
        expect(shell.className).toContain('smd-page-text-light');
        expect(sectionPhotoTint(shown, 0, onDark)).toBeUndefined();
    });

    it('keeps the theme colour on a light colour', () => {
        expect(onPageBackdrop(ctx, '#FFFFFF')).toEqual({ ...ctx, pageBackdrop: true });
    });

    it("goes back to the theme's colour on a light background of the section's own", () => {
        const shell = sectionShell(own('#FFFFFF'), 0, onDark);
        expect(shell.style.color).toBe(ctx.textColor);
        expect(shell.className).not.toContain('smd-page-text');
    });

    it("never changes the host's own colour", () => {
        const mine = { ...SAMPLE_DOCUMENT, overrides: { ...SAMPLE_DOCUMENT.overrides, textColor: '#7A1F3D' } };
        const look = { ...onPageBackdrop(buildRenderContext(mine, SAMPLE_THEME, media), dark), ownBackgrounds: true };
        expect(look.textColor).toBe('#7A1F3D');
        expect(sectionShell(own('#1B2A4A'), 0, look).style.color).toBe('#7A1F3D');
    });
});

describe('feed text', () => {
    it('is centred on the feed whatever its own alignment', () => {
        expect(textStyleCss({ align: 'left' }, { role: 'body', contrast: 'normal' }, { ...ctx, centerText: true }).textAlign).toBe('center');
        expect(textStyleCss({ align: 'left' }, { role: 'body', contrast: 'normal' }, ctx).textAlign).toBe('left');
    });

    it('draws letter spacing and capitals', () => {
        const css = textStyleCss({ letterSpacing: 2, uppercase: true }, { role: 'title', contrast: 'normal' }, ctx);
        expect(css.letterSpacing).toBe('2px');
        expect(css.textTransform).toBe('uppercase');
    });
});

// A new event's invitation on the feed (lib/feedThemeLook.ts).
describe('the theme look', () => {
    const base = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, media);
    const section = SAMPLE_DOCUMENT.sections.find((item) => item.type === 'faq')!;
    const on = (background: InvitationSection['style']['background']) => ({ ...section, textStyles: {}, style: { ...section.style, background, textContrast: 'auto' } }) as InvitationSection;
    const auto = on({ kind: 'theme', slot: 'auto' });
    const look = { ...base, themeLook: { autoSlots: new Map([[section.id, 'top' as const]]), slotText: { top: '#D7C5AD' } } };

    it("draws the slot the page's order gives an auto section, with the theme's colour for it", () => {
        const shell = sectionShell(auto, 1, look);
        expect(shell.style).toMatchObject({ '--smd-bg-desktop': expect.stringContaining('m-top'), color: '#D7C5AD' });
        expect(shell.className).not.toContain('smd-page-text');
    });

    it('marks light text, for the cards on its background', () => {
        const written = (top: string) => sectionShell(auto, 1, { ...look, themeLook: { ...look.themeLook, slotText: { top } } }).className;
        expect(written('#D7C5AD')).toContain('smd-light-text');
        expect(written('#92763a')).not.toContain('smd-light-text');
        expect(sectionShell(auto, 1, { ...base, textColor: '#ffffff' }).className).not.toContain('smd-light-text');
    });

    it("never tints the theme's own picture, only for the host's colour or behind the host's photo", () => {
        expect(sectionPhotoTint(auto, 1, look)).toBeUndefined();
        expect(sectionPhotoTint(auto, 1, { ...look, themeLook: { ...look.themeLook, slotText: {} } })).toBeUndefined();
        expect(sectionPhotoTint(auto, 1, { ...look, textColor: '#7A1F3D', hostTextColor: true })).toMatchObject({ textColor: '#7A1F3D' });
        expect(sectionPhotoTint(on({ kind: 'image', image: { source: 'media', mediaId: 'm-photo' } }), 1, look)).toBeDefined();
    });

    it("gives a colour far too weak for the background the theme's own colour there, not an olive shade of yellow", () => {
        const slotTone = { top: { mean: 0.84, dark: 0.82, light: 0.86 } };
        const measured = { ...look, themeLook: { ...look.themeLook, slotText: { top: '#92763a' }, slotTone } };
        const { readable } = sectionTextCtx(auto, 1, measured);
        expect(readable!('#d6c36f')).toBe(readable!('#92763a'));
    });

    it('writes in white on a soft dark tint where no shade reads across the picture', () => {
        const varied = { ...look, themeLook: { ...look.themeLook, slotTone: { top: { mean: 0.21, dark: 0.16, light: 0.29 } } } };
        expect(sectionShell(auto, 1, varied).style.color).toBe('#FFFFFF');
        expect(sectionPhotoTint(auto, 1, varied)).toMatchObject({ textColor: '#FFFFFF' });
    });

    it("writes in a shade of the theme's colours that reads on the measured picture", () => {
        const beige = { mean: 0.71, dark: 0.69, light: 0.73 };
        const measured = { ...look, themeLook: { ...look.themeLook, slotTone: { top: beige } } };
        const color = sectionShell(auto, 1, measured).style.color as string;
        expect(contrastOn(beige, color)).toBeGreaterThanOrEqual(4.5);
        const own = textStyleCss({ color: '#d6c36f' }, { role: 'title', contrast: 'normal' }, sectionTextCtx(auto, 1, measured)).color as string;
        expect(contrastOn(beige, own)).toBeGreaterThanOrEqual(4.5);
        // Not measured yet, on the host's own text colour, or off the theme look: as designed.
        expect(textStyleCss({ color: '#d6c36f' }, { role: 'title', contrast: 'normal' }, sectionTextCtx(auto, 1, look)).color).toBe('#d6c36f');
        expect(sectionTextCtx(auto, 1, { ...measured, hostTextColor: true }).readable).toBeUndefined();
        expect(sectionTextCtx(auto, 1, base)).toBe(base);
    });

    it("draws the theme's buttons in a shade their text reads on", () => {
        const theme = { ...SAMPLE_THEME, colors: { ...SAMPLE_THEME.colors, buttonBg: '#a98f6a', buttonText: '#f8f3e8' } };
        const vars = themeCssVars({ ...look, theme }) as Record<string, string>;
        expect(vars['--btn-text']).toBe('#f8f3e8');
        expect(contrastOn(vars['--btn-bg'], '#f8f3e8')).toBeGreaterThanOrEqual(4.5);
        expect(themeCssVars({ ...base, theme })).toMatchObject({ '--btn-bg': '#a98f6a' });
    });

    it('gives a block saved without a look the background too', () => {
        expect(sectionBackground(on({ kind: 'color', color: 'transparent' }), 1, look).hasThemeImage).toBe(true);
    });

    it('draws a section on the background the look moved it to, not on its stored one', () => {
        const section = on({ kind: 'theme', slot: 'content' });
        const moved = { ...look, themeLook: { ...look.themeLook!, autoSlots: new Map([[section.id, 'top' as const]]) } };
        expect(sectionBackground(section, 1, moved)).toEqual(sectionBackground(on({ kind: 'theme', slot: 'top' }), 1, look));
    });

    it("keeps a theme's negative margins only as far as the space between texts", () => {
        const css = textStyleCss({ size: 24, marginTop: -4, marginBottom: -35 }, { role: 'body', contrast: 'normal' }, look);
        expect(css).toMatchObject({ marginTop: '-4px', marginBottom: '-14px' });
        expect(textStyleCss({ size: 24, marginBottom: -35 }, { role: 'body', contrast: 'normal' }, base).marginBottom).toBe('-35px');
    });

    it("keeps the designer's colour, and text on it readable", () => {
        const shell = sectionShell(on({ kind: 'color', color: '#1B1B1B' }), 1, look);
        expect(shell.style).toMatchObject({ background: '#1B1B1B' });
        expect(contrastOn('#1B1B1B', shell.style.color as string)).toBeGreaterThanOrEqual(4.5);
        expect(shell.className).toContain('smd-light-text');
    });
});
