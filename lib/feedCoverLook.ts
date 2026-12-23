import type { CSSProperties } from 'react';

import type { InvitationElement } from '@/lib/invitation/elements';
import { type RenderContext, sectionTextCtx, textStyleCss } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// The cover of a new event's invitation in the theme's design (docs/superpowers/specs/2026-12-22-finished-look-design.md):
// the title under the main photo as the theme writes it, with the theme's own pictures above and below.

export type FeedCoverLook = {
    title: CSSProperties;
    // The size the theme writes the title in, in pixels.
    titleSize: number;
    above: InvitationElement[];
    below: InvitationElement[];
};

// The title's size on a theme that names none.
const TITLE_SIZE = 40;

// Null outside the theme's look: the cover draws as it always did.
export function feedCoverLook(cover: InvitationSection, ctx: RenderContext): FeedCoverLook | null {
    if (!ctx.themeLook || cover.type !== 'feedCover') return null;
    const { titleStyle = {} } = cover.data;
    const { size = TITLE_SIZE, ...style } = titleStyle;
    const title = textStyleCss({ font: ctx.titleFont, ...style }, { role: 'title', contrast: 'normal' }, sectionTextCtx(cover, 0, ctx));
    const frame = cover.elements.findIndex((element) => element.kind === 'photoFrame');
    const pictures = cover.elements.map((element, index) => ({ element, index })).filter(({ element }) => element.kind === 'image');
    return {
        title: { ...title, color: title.color ?? 'var(--site-text)' },
        titleSize: size,
        above: pictures.filter(({ index }) => index < frame).map(({ element }) => element),
        below: pictures.filter(({ index }) => index > frame).map(({ element }) => element),
    };
}
