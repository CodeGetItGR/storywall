import type { CSSProperties } from 'react';

import type { FeedTopView } from '@/hooks/useFeedTop';
import { contrastRatio, MIN_INK_CONTRAST, mixColors } from '@/lib/contrast';
import { defaultLookWash } from '@/lib/defaultLook';
import { feedCoverText } from '@/lib/feedCoverLook';
import { WALL_TEXT } from '@/lib/feedLayout';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { cssUrl, sectionBackground, sectionBackgroundPhotos } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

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

function readableInk(paper: string, text: string): string {
    for (let amount = 0.22; amount < 1; amount += 0.06) {
        const ink = mixColors(text, INK_END, amount);
        if (contrastRatio(ink, paper) >= MIN_INK_CONTRAST) return ink;
    }
    return INK_END;
}

export type OpeningLookSource = Pick<FeedTopView, 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'> & {
    frame: Pick<FeedTopView['frame'], 'cover'>;
};

// A wall theme without a title colour has the app's ink in its place: the line comes from its page instead, gold on white.
function lineColor({ primary, secondary }: ThemeDesign['colors']): string {
    if (primary !== WALL_TEXT) return colorInputValue(primary, GOLD);
    const page = colorInputValue(secondary, WHITE);
    return page.toUpperCase() === WHITE ? GOLD : mixColors(page, INK_END, 0.35);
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

export function openingLook(source: OpeningLookSource): OpeningLook {
    const { ctx, frame } = source;
    const { colors } = ctx.theme;
    const line = lineColor(colors);
    const paper = mixColors(WHITE, line, 0.27);
    const title = feedCoverText(frame.cover, ctx);
    const page = pageOf(source);
    return {
        line,
        paper,
        side: mixColors(paper, line, 0.16),
        low: mixColors(paper, WHITE, 0.28),
        dark: mixColors(line, '#2A2015', 0.35),
        ink: readableInk(paper, colorInputValue(colors.text, '#3d3428')),
        seal: mixColors(colorInputValue(colors.buttonBg, line), '#5A1F10', 0.14),
        text: title.color,
        titleFont: title.font,
        bodyFont: ctx.bodyFont,
        page,
        top: coverTop(source, page.color),
    };
}

export const pictureFor = (picture: OpeningPicture, wide: boolean) => (wide ? picture.desktop : picture.mobile);

// The tile's size is the invitation's own (invitation.css), for a fit that names it.
function pictureStyle(color: string, picture: OpeningPicture, wide: boolean): CSSProperties {
    return {
        '--smd-bg-tile-size': wide ? '720px' : '390px',
        backgroundColor: color,
        backgroundImage: cssUrl(pictureFor(picture, wide)),
        ...picture.fit,
    } as CSSProperties;
}

// The page's own background, for whatever the opening stands on.
export function pageStyle({ page: { color, picture, wash } }: OpeningLook, wide: boolean): CSSProperties {
    return picture ? pictureStyle(color, picture, wide) : { background: wash ?? color };
}

// The invitation's top: what the page draws behind the title there, or the page's background.
export function topStyle(look: OpeningLook, wide: boolean): CSSProperties {
    if (!look.top) return pageStyle(look, wide);
    const { color, picture } = look.top;
    return picture ? pictureStyle(color, picture, wide) : { background: color };
}

// A theme's picture big enough to line an envelope with; a small tile would be blown up.
export const liningOf = ({ page }: OpeningLook, wide: boolean) => (page.picture && !page.tiled ? pictureFor(page.picture, wide) : null);

// What has to have loaded before the opening shows.
export function openingPictures({ page, top }: OpeningLook, wide: boolean): string[] {
    return [page.picture, top?.picture].flatMap((picture) => (picture ? [pictureFor(picture, wide)] : []));
}
