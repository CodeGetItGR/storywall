import type { CSSProperties } from 'react';

import type { InvitationElement } from '@/lib/invitation/elements';
import { type RenderContext, resolveTextColor, sectionTextCtx, textStyleCss, themeLookTextColor } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// The cover of a new event's invitation in the theme's design (docs/superpowers/specs/2026-12-22-finished-look-design.md):
// the title under the main photo as the theme writes it, with the theme's own pictures above and below.

export type FeedCoverLook = {
    title: CSSProperties;
    // The size the theme writes the title in, in pixels.
    titleSize: number;
    // The "&" between two names, against the title's size.
    joiner: CSSProperties;
    above: InvitationElement[];
    below: InvitationElement[];
};

// The title's size on a theme that names none.
const TITLE_SIZE = 40;
// The "&" on a theme without a couple's names.
const JOINER_SCALE = 2 / 3;

// Null outside the theme's look: the cover draws as it always did.
export function feedCoverLook(cover: InvitationSection, ctx: RenderContext): FeedCoverLook | null {
    if (!ctx.themeLook || cover.type !== 'feedCover') return null;
    const { titleStyle = {}, joinerStyle = {} } = cover.data;
    const { size = TITLE_SIZE, ...style } = titleStyle;
    const textCtx = sectionTextCtx(cover, 0, ctx);
    const title = textStyleCss({ font: ctx.titleFont, ...style }, { role: 'title', contrast: 'normal' }, textCtx);
    const { size: joinerSize = size * JOINER_SCALE, ...joiner } = joinerStyle;
    const frame = cover.elements.findIndex((element) => element.kind === 'photoFrame');
    const pictures = cover.elements.map((element, index) => ({ element, index })).filter(({ element }) => element.kind === 'image');
    return {
        title: { ...title, color: title.color ?? 'var(--site-text)' },
        titleSize: size,
        joiner: { ...textStyleCss(joiner, { role: 'title', contrast: 'normal' }, textCtx), fontSize: `${(joinerSize / size).toFixed(3)}em` },
        above: pictures.filter(({ index }) => index < frame).map(({ element }) => element),
        below: pictures.filter(({ index }) => index > frame).map(({ element }) => element),
    };
}

// The title's colour and font as plain values, for the openings, which are drawn outside the page.
export function feedCoverText(cover: InvitationSection, ctx: RenderContext): { color: string; font: string } {
    const own = ctx.themeLook && cover.type === 'feedCover' ? (cover.data.titleStyle ?? {}) : {};
    return {
        color: resolveTextColor('normal', own.color, sectionTextCtx(cover, 0, ctx)) ?? themeLookTextColor(cover, 0, ctx),
        font: own.font && own.font !== 'inherit' ? own.font : ctx.titleFont,
    };
}
