import type { CSSProperties } from 'react';

import type { FeedTopView } from '@/hooks/useFeedTop';
import { contrastRatio, MIN_INK_CONTRAST, mixColors } from '@/lib/contrast';
import { defaultLookWash } from '@/lib/defaultLook';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { cssUrl } from '@/lib/invitation/render';

export type OpeningPicture = { mobile: string; desktop: string };

// The colours, fonts and pictures an opening is drawn with, all from the theme the invitation wears.
export type OpeningLook = {
    // The theme's own line colour, and the text colour of what stands on the page's background.
    line: string;
    text: string;
    paper: string;
    // The paper in shade, in light, and the darkest shade.
    side: string;
    low: string;
    dark: string;
    // Text on the paper.
    ink: string;
    seal: string;
    titleFont: string;
    bodyFont: string;
    // The invitation's page: its colour, and the theme's picture or the default look's gradient over it.
    page: { color: string; picture: OpeningPicture | null; tiled: boolean; wash: string | null };
    // The theme's picture at the invitation's top.
    top: OpeningPicture | null;
};

const INK_END = '#1C1408';

function readableInk(paper: string, text: string): string {
    for (let amount = 0.22; amount < 1; amount += 0.06) {
        const ink = mixColors(text, INK_END, amount);
        if (contrastRatio(ink, paper) >= MIN_INK_CONTRAST) return ink;
    }
    return INK_END;
}

export type OpeningLookSource = Pick<FeedTopView, 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'>;

export function openingLook({ ctx, backdrop, pageBackground, defaultLook }: OpeningLookSource): OpeningLook {
    const { colors, backgrounds } = ctx.theme;
    const line = colorInputValue(colors.primary, '#b89c75');
    const text = colorInputValue(colors.text, '#3d3428');
    const paper = mixColors('#FFFFFF', line, 0.27);
    const { mobile, desktop } = backgrounds.top;
    const topMobile = mobile && ctx.media(mobile.mediaId);
    const topDesktop = desktop && ctx.media(desktop.mediaId);
    const top = topMobile ?? topDesktop;
    return {
        line,
        text: ctx.textColor,
        paper,
        side: mixColors(paper, line, 0.16),
        low: mixColors(paper, '#FFFFFF', 0.28),
        dark: mixColors(line, '#2A2015', 0.35),
        ink: readableInk(paper, text),
        seal: mixColors(colorInputValue(colors.buttonBg, line), '#5A1F10', 0.14),
        titleFont: ctx.titleFont,
        bodyFont: ctx.bodyFont,
        page: {
            color: pageBackground ?? backdrop?.color ?? '#FFFFFF',
            picture: backdrop?.image ?? null,
            tiled: backdrop?.tiled ?? false,
            wash: defaultLook && defaultLookWash(defaultLook),
        },
        top: top ? { mobile: top, desktop: topDesktop ?? top } : null,
    };
}

export const pictureFor = (picture: OpeningPicture, wide: boolean) => (wide ? picture.desktop : picture.mobile);

// The page's own background, for whatever the opening stands on.
export function pageStyle({ page }: OpeningLook, wide: boolean): CSSProperties {
    const { color, picture, tiled, wash } = page;
    if (!picture) return { background: wash ?? color };
    return {
        backgroundColor: color,
        backgroundImage: cssUrl(pictureFor(picture, wide)),
        backgroundPosition: 'center top',
        ...(tiled ? { backgroundSize: `${wide ? 720 : 390}px auto`, backgroundRepeat: 'repeat' } : { backgroundSize: 'cover' }),
    };
}

// The invitation's top: the theme's picture there, or the page's background.
export function topStyle(look: OpeningLook, wide: boolean): CSSProperties {
    if (!look.top) return pageStyle(look, wide);
    return {
        backgroundColor: look.page.color,
        backgroundImage: cssUrl(pictureFor(look.top, wide)),
        backgroundPosition: 'center top',
        backgroundSize: 'cover',
    };
}

// A theme's picture big enough to line an envelope with; a small tile would be blown up.
export const liningOf = ({ page }: OpeningLook, wide: boolean) => (page.picture && !page.tiled ? pictureFor(page.picture, wide) : null);

// What has to have loaded before the opening shows.
export function openingPictures(look: OpeningLook, wide: boolean): string[] {
    return [look.page.picture, look.top].flatMap((picture) => (picture ? [pictureFor(picture, wide)] : []));
}
