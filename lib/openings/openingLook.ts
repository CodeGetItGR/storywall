import type { CSSProperties } from 'react';

import type { FeedTopView } from '@/hooks/useFeedTop';
import { contrastRatio, MIN_INK_CONTRAST, mixColors } from '@/lib/contrast';
import { defaultLookWash } from '@/lib/defaultLook';
import { feedCoverText } from '@/lib/feedCoverLook';
import { WALL_TEXT, WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { feedBackdropSurface } from '@/lib/feedPageBackdrop';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { cssUrl, sectionBackground, sectionBackgroundPhotos } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { WIDE_FROM } from '@/lib/openings/opening';
import { readableShade } from '@/lib/pageTone';

// fit: how the page draws it (size, repeat, position).
export type OpeningPicture = { mobile: string; desktop: string; fit: CSSProperties };

// The colours, fonts and pictures an opening is drawn with, all from the theme the invitation wears.
export type OpeningLook = {
    // The theme's own line colour.
    line: string;
    paper: string;
    // The paper in shade, in light, and the darkest shade.
    side: string;
    low: string;
    dark: string;
    // Text on the paper.
    ink: string;
    // The title straight on the page's background.
    pageInk: string;
    // Behind it where the page is a picture, which can be light and dark in places. Null on a plain colour.
    pageGlow: string | null;
    // The initials on the frosted glass, over a page of any colour.
    glassInk: string;
    seal: string;
    // The title's own colour and font on the page.
    text: string;
    titleFont: string;
    bodyFont: string;
    // The invitation's page: its colour, and the theme's picture or the default look's gradient over it.
    page: { color: string; picture: OpeningPicture | null; tiled: boolean; wash: string | null };
    // What the page draws behind the invitation's title. Null where that is the page itself.
    top: { color: string; picture: OpeningPicture | null } | null;
};

const INK_END = '#1C1408';
const GOLD = '#b89c75';
const WHITE = '#FFFFFF';
// Enough for big letters (WCAG).
const MIN_BIG_CONTRAST = 3;
// How white the frosted glass is where the initials stand (.opening-frost), over the darkest page there can be.
const DARKEST_GLASS = mixColors('#000000', WHITE, 0.55);

function readableInk(paper: string, text: string, contrast: number): string {
    for (let amount = 0.22; amount < 1; amount += 0.06) {
        const ink = mixColors(text, INK_END, amount);
        if (contrastRatio(ink, paper) >= contrast) return ink;
    }
    return INK_END;
}

// The shade behind such a title that sets its colour off: the paper under dark letters, a dark one under light letters.
// Black or white for the few colours neither reads against.
const glowBehind = (text: string, paper: string) =>
    [paper, INK_END, '#000000', WHITE].find((shade) => contrastRatio(text, shade) >= MIN_INK_CONTRAST) ?? paper;

export type OpeningLookSource = Pick<FeedTopView, 'ctx' | 'themeId' | 'backdrop' | 'pageBackground' | 'defaultLook'> & {
    frame: Pick<FeedTopView['frame'], 'cover'>;
};

// A wall theme without a title colour has the app's ink in its place: the line comes from its page instead, gold on white.
function lineColor({ primary, secondary }: ThemeDesign['colors']): string {
    if (primary !== WALL_TEXT) return colorInputValue(primary, GOLD);
    const page = colorInputValue(secondary, WHITE);
    return page.toUpperCase() === WHITE ? GOLD : mixColors(page, INK_END, 0.35);
}

// The page draws the title as the app does on a wall theme, unless it wears a theme's look.
const onWallTheme = ({ ctx, themeId }: OpeningLookSource) => !ctx.themeLook && themeId === WALL_THEME_ID;

// The title's colour on the page. A wall theme's own title colour always shows on the theme's own background; on a page
// colour the host picked, only where it reads (onSurface in lib/feedPageTheme.ts). own: the cover's, everywhere else.
function titleColor(source: OpeningLookSource, own: string): string {
    if (!onWallTheme(source)) return own;
    const { ctx, pageBackground } = source;
    const { primary } = ctx.theme.colors;
    return !pageBackground || contrastRatio(primary, pageBackground) >= MIN_INK_CONTRAST ? primary : own;
}

// The title's font on the page. A wall theme without a heading font names the app's sans, but the page writes the title
// in Alegreya (components/feed/BannerTitle.tsx).
function pageTitleFont(source: OpeningLookSource, own: string): string {
    return onWallTheme(source) && own === wallThemeDesign(null).fonts.title ? 'var(--font-alegreya)' : own;
}

// The page behind everything. Without a backdrop, a page colour or the default look, it is a wall theme's.
function pageOf({ ctx, backdrop, pageBackground, defaultLook }: OpeningLookSource): OpeningLook['page'] {
    return {
        color: pageBackground ?? backdrop?.color ?? (defaultLook ? WHITE : colorInputValue(ctx.theme.colors.secondary, WHITE)),
        picture: backdrop?.image
            ? {
                  ...backdrop.image,
                  fit: { backgroundSize: backdrop.size, backgroundRepeat: backdrop.repeat, backgroundPosition: backdrop.position },
              }
            : null,
        tiled: backdrop?.tiled ?? false,
        wash: defaultLook && defaultLookWash(defaultLook),
    };
}

// What the page looks like behind text. Null for a theme's picture nobody has measured.
function pageSurface({ backdrop, defaultLook }: OpeningLookSource, pageColor: string) {
    if (backdrop) return feedBackdropSurface(backdrop);
    return defaultLook?.tint ?? pageColor;
}

// In a theme's look the cover has a background of its own: the theme's picture there, or a colour.
function coverTop({ ctx, frame }: OpeningLookSource, pageColor: string): OpeningLook['top'] {
    if (!ctx.themeLook || ctx.themeLook.isDefault) return null;
    const { style } = sectionBackground(frame.cover, 0, ctx);
    const pictures = sectionBackgroundPhotos(frame.cover, 0, ctx);
    if (!pictures) return { color: typeof style.background === 'string' ? style.background : pageColor, picture: null };
    const { backgroundSize, backgroundRepeat } = style;
    // The card shows the top of the cover, which can be taller than the screen.
    return { color: pageColor, picture: { ...pictures, fit: { backgroundSize, backgroundRepeat, backgroundPosition: 'center top' } } };
}

// A backdrop takes its theme's colour as it is, which can be short or see-through: the maths below needs six digits.
const withReadableColor = (source: OpeningLookSource): OpeningLookSource =>
    source.backdrop ? { ...source, backdrop: { ...source.backdrop, color: colorInputValue(source.backdrop.color, WHITE) } } : source;

export function openingLook(given: OpeningLookSource): OpeningLook {
    const source = withReadableColor(given);
    const { ctx, frame } = source;
    const { colors } = ctx.theme;
    const line = lineColor(colors);
    const paper = mixColors(WHITE, line, 0.27);
    const title = feedCoverText(frame.cover, ctx);
    const page = pageOf(source);
    const text = colorInputValue(colors.text, '#3d3428');
    const ink = readableInk(paper, text, MIN_INK_CONTRAST);
    const surface = pageSurface(source, page.color);
    const pageInk = surface ? readableShade(surface, ink) : ink;
    return {
        line,
        paper,
        side: mixColors(paper, line, 0.16),
        low: mixColors(paper, WHITE, 0.28),
        dark: mixColors(line, '#2A2015', 0.35),
        ink,
        pageInk,
        pageGlow: page.picture ? glowBehind(pageInk, paper) : null,
        glassInk: readableInk(DARKEST_GLASS, text, MIN_BIG_CONTRAST),
        seal: mixColors(colorInputValue(colors.buttonBg, line), '#5A1F10', 0.14),
        text: titleColor(source, title.color),
        titleFont: pageTitleFont(source, title.font),
        bodyFont: ctx.bodyFont,
        page,
        top: coverTop(source, page.color),
    };
}

// Everything below takes the screen's width in pixels: the page picks its backdrop by that alone.
const drawsWide = (width: number) => width >= WIDE_FROM;

export const pictureFor = (picture: OpeningPicture, width: number) => (drawsWide(width) ? picture.desktop : picture.mobile);

// The tile's size is the invitation's own (invitation.css), for a fit that names it.
function pictureStyle(color: string, picture: OpeningPicture, width: number): CSSProperties {
    return {
        '--smd-bg-tile-size': drawsWide(width) ? '720px' : '390px',
        backgroundColor: color,
        backgroundImage: cssUrl(pictureFor(picture, width)),
        ...picture.fit,
    } as CSSProperties;
}

// The page's own background, for whatever the opening stands on.
export function pageStyle({ page: { color, picture, wash } }: OpeningLook, width: number): CSSProperties {
    return picture ? pictureStyle(color, picture, width) : { background: wash ?? color };
}

// The invitation's top: what the page draws behind the title there, or the page's background.
export function topStyle(look: OpeningLook, width: number): CSSProperties {
    if (!look.top) return pageStyle(look, width);
    const { color, picture } = look.top;
    return picture ? pictureStyle(color, picture, width) : { background: color };
}

// A theme's picture big enough to line an envelope with; a small tile would be blown up.
export const liningOf = ({ page }: OpeningLook, width: number) => (page.picture && !page.tiled ? pictureFor(page.picture, width) : null);

// What has to have loaded before the opening shows.
export function openingPictures({ page, top }: OpeningLook, width: number): string[] {
    return [page.picture, top?.picture].flatMap((picture) => (picture ? [pictureFor(picture, width)] : []));
}
