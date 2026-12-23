import type { CSSProperties } from 'react';

import { contrastRatio, MIN_INK_CONTRAST } from '@/lib/contrast';
import { buttonTextOn } from '@/lib/invitation/buttonText';
import { dateFieldIsTitle } from '@/lib/invitation/dateDisplay';
import type { TextStyle } from '@/lib/invitation/primitives';
import {
    type RenderContext,
    resolveFont,
    resolveTextColor,
    shadeOn,
    type TextContrast,
    type TextRole,
    textStyleCss,
} from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { readableTextOn } from '@/lib/pageTone';

// Styles of a section's own fields and the CSS variables some sections set,
// ported from the old renderer's tb(), wedartDateTextBlock() and section
// markup.

export type FieldTag = 'div' | 'span' | 'p' | 'small' | 'h2' | 'h3' | 'h4';

// Headings, and fields the old renderer marked as names or big date parts,
// take the title font.
const TITLE_FIELD_CLASS = /(?:date-number|date-day|couple-name|couple-names-amp)/;

export function fieldTextRole(tag: FieldTag, className: string): TextRole {
    return /^h[1-4]$/.test(tag) || TITLE_FIELD_CLASS.test(className) ? 'title' : 'body';
}

export function fieldStyle(section: InvitationSection, path: string): TextStyle {
    return section.textStyles[path] ?? {};
}

export function fieldTextCss(
    section: InvitationSection,
    path: string,
    tag: FieldTag,
    className: string,
    contrast: TextContrast,
    ctx: RenderContext,
): CSSProperties {
    return textStyleCss(fieldStyle(section, path), { role: fieldTextRole(tag, className), contrast }, ctx);
}

// Date fields keep their preset's size and spacing; a host's own size and
// margins come in as variables the preset clamps.
export function dateTextCss(
    section: InvitationSection,
    path: string,
    className: string,
    contrast: TextContrast,
    ctx: RenderContext,
): CSSProperties {
    const style = fieldStyle(section, path);
    const css: Record<string, string | number | undefined> = {
        fontFamily: resolveFont(style.font, dateFieldIsTitle(className) ? 'title' : 'body', ctx),
        color: resolveTextColor(contrast, style.color, ctx),
        '--wedart-date-margin-top': `${style.marginTop ?? 0}px`,
        '--wedart-date-margin-bottom': `${style.marginBottom ?? 0}px`,
    };
    if (style.size) css['--wedart-date-user-size'] = `${style.size}px`;
    if (style.bold) css.fontWeight = 700;
    if (style.italic) css.fontStyle = 'italic';
    return css as CSSProperties;
}

// A section's own font, when it has one.
function ownFont(font: string | undefined): string | undefined {
    return font || undefined;
}

function cssVars(vars: Record<string, string | undefined>): CSSProperties | undefined {
    const defined = Object.entries(vars).filter((entry): entry is [string, string] => Boolean(entry[1]));
    return defined.length ? (Object.fromEntries(defined) as CSSProperties) : undefined;
}

const px = (value: number | undefined) => (value === undefined ? undefined : `${value}px`);

type CountdownData = Extract<InvitationSection, { type: 'countdown' }>['data'];

export function countdownVars(data: CountdownData, contrast: TextContrast, ctx: RenderContext): CSSProperties | undefined {
    const style = data.numberStyle ?? {};
    return cssVars({
        '--cd-font': ownFont(style.font),
        '--cd-size': px(style.size),
        '--cd-color': resolveTextColor(contrast, style.color, ctx),
    });
}

// Text on a fill of its own, where the section's text is white or black for the page behind it (.smd-page-text).
function textOnFill(fill: string | undefined): string | undefined {
    return fill && /^#[0-9a-f]{6}$/i.test(fill) ? readableTextOn(fill) : undefined;
}

// On a new event's invitation a card's text is the theme's own colour, in the shade that reads on the card.
function cardText(fill: string | undefined, ctx: RenderContext): string | undefined {
    const plain = textOnFill(fill);
    return ctx.themeLook && fill && plain ? shadeOn(fill, ctx.textColor) : plain;
}

// The context of the texts inside a card: on a new event's invitation they read on the card's own fill.
export function onCard(fill: string | undefined, ctx: RenderContext): RenderContext {
    if (!ctx.themeLook || !fill || !textOnFill(fill)) return ctx;
    return { ...ctx, readable: (color) => shadeOn(fill, color) };
}

type FaqData = Extract<InvitationSection, { type: 'faq' }>['data'];

export function faqVars(data: FaqData, contrast: TextContrast, section: RenderContext): CSSProperties | undefined {
    const style = data.faqStyle ?? {};
    const ctx = onCard(style.fillColor, section);
    return cssVars({
        '--faq-q-font': ownFont(style.questionFont),
        '--faq-a-font': ownFont(style.answerFont),
        '--faq-q-size': px(style.questionSize),
        '--faq-a-size': px(style.answerSize),
        '--faq-q-color': resolveTextColor(contrast, style.questionColor, ctx),
        '--faq-a-color': resolveTextColor(contrast, style.answerColor, ctx),
        '--faq-fill-color': style.fillColor,
        '--faq-fill-text': cardText(style.fillColor, ctx),
        '--faq-border-color': style.borderColor,
        '--faq-border-width': px(style.borderWidth),
    });
}

type IconStyle = { font?: string; color?: string };

export function contactVars(iconStyle: IconStyle | undefined): CSSProperties | undefined {
    return cssVars({ '--contact-font': ownFont(iconStyle?.font), '--contact-color': iconStyle?.color });
}

type RsvpData = Extract<InvitationSection, { type: 'rsvp' }>['data'];

export function rsvpVars(data: RsvpData, contrast: TextContrast, ctx: RenderContext): CSSProperties | undefined {
    const style = data.formStyle ?? {};
    return cssVars({
        '--rsvp-label-font': ownFont(style.labelFont),
        '--rsvp-label-color': resolveTextColor(contrast, style.labelColor, ctx),
        '--rsvp-label-size': px(style.labelSize),
        '--rsvp-field-fill-color': style.fieldFillColor,
        '--rsvp-field-text': textOnFill(style.fieldFillColor),
        '--rsvp-field-border-color': style.fieldBorderColor,
        '--rsvp-field-border-width': px(style.fieldBorderWidth),
        '--rsvp-field-radius': px(style.fieldRadius),
        '--rsvp-option-selected-color': style.optionSelectedColor,
        '--rsvp-btn-bg': style.buttonBg,
        // The theme's button text is chosen for the theme's button colour, so the form's own colour needs its own.
        '--rsvp-btn-color': style.buttonColor ?? (style.buttonBg && !ctx.theme.colors.buttonText ? buttonTextOn(style.buttonBg) : undefined),
        '--rsvp-btn-font': ownFont(style.buttonFont),
        // The pop-up is white: the host's label colour only where it reads there, else ink.
        '--rsvp-dialog-label-color': readsOnWhite(style.labelColor) ? style.labelColor : undefined,
    });
}

const OPAQUE_HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function readsOnWhite(color: string | undefined): color is string {
    return Boolean(color && OPAQUE_HEX.test(color) && contrastRatio(color, '#FFFFFF') >= MIN_INK_CONTRAST);
}

type AccommodationData = Extract<InvitationSection, { type: 'accommodation' }>['data'];

export function stayVars(data: AccommodationData, ctx: RenderContext): CSSProperties | undefined {
    const style = data.cardStyle ?? {};
    return cssVars({
        '--stay-border-width': px(style.borderWidth),
        '--stay-border-color': style.borderColor,
        '--stay-fill-color': style.fillColor,
        '--stay-fill-text': cardText(style.fillColor, ctx),
    });
}

export type ProgramStyle = NonNullable<Extract<InvitationSection, { type: 'program' }>['data']['programStyle']>;

export function programVars(style: ProgramStyle | undefined, contrast: TextContrast, ctx: RenderContext): CSSProperties | undefined {
    return cssVars({
        '--program-color': style?.color,
        '--program-time-font': ownFont(style?.timeFont),
        '--program-time-size': px(style?.timeSize),
        '--program-time-color': resolveTextColor(contrast, style?.timeColor, ctx),
        '--program-label-font': ownFont(style?.labelFont),
        '--program-label-size': px(style?.labelSize),
        '--program-description-size': px(style?.descriptionSize),
        '--program-label-color': resolveTextColor(contrast, style?.labelColor, ctx),
        '--program-line-width': style?.lineWidth ? px(style.lineWidth) : undefined,
        '--program-font': ownFont(style?.font),
        '--program-size': px(style?.size),
        '--program-icon-color': style?.iconColor,
        '--program-node-color': style?.nodeColor,
    });
}

type FooterData = Extract<InvitationSection, { type: 'footer' }>['data'];

export function footerTextCss(data: FooterData, contrast: TextContrast, ctx: RenderContext): CSSProperties | undefined {
    const css: CSSProperties = {};
    const color = resolveTextColor(contrast, data.textColor, ctx);
    if (color) css.color = color;
    const font = ownFont(data.font);
    if (font) css.fontFamily = font;
    return Object.keys(css).length ? css : undefined;
}
