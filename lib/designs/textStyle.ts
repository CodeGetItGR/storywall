import type { CSSProperties } from 'react';

import type { TextStyle } from '@/lib/invitation/primitives';

// Only what the host chose for one text. Everything else stays the design's, unlike textStyleCss, which also sets the
// theme's font, colour, centring and side margins.
export function hostTextStyle(style: TextStyle | undefined): CSSProperties {
    if (!style) return {};
    const css: CSSProperties = {};
    if (style.font) css.fontFamily = style.font;
    if (style.size) css.fontSize = `${style.size}px`;
    if (style.color) css.color = style.color;
    if (style.align) css.textAlign = style.align;
    if (style.bold !== undefined) css.fontWeight = style.bold ? 700 : 400;
    if (style.italic !== undefined) css.fontStyle = style.italic ? 'italic' : 'normal';
    if (style.letterSpacing !== undefined) css.letterSpacing = `${style.letterSpacing}px`;
    if (style.uppercase !== undefined) css.textTransform = style.uppercase ? 'uppercase' : 'none';
    if (style.lineHeight !== undefined) css.lineHeight = style.lineHeight;
    if (style.marginTop !== undefined) css.marginTop = `${style.marginTop}px`;
    if (style.marginBottom !== undefined) css.marginBottom = `${style.marginBottom}px`;
    return css;
}
