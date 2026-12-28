import type { CSSProperties, ReactNode } from 'react';

import { INK_COLOR, MIN_INK_CONTRAST } from '@/lib/contrast';
import { FEED_SECTION_COLORS } from '@/lib/feedColorControls';
import { activeEffect, revealsBackground, type SectionEffect } from '@/lib/invitation/backgroundEffects';
import { buttonTextOn } from '@/lib/invitation/buttonText';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import { colorInputValue } from '@/lib/invitation/colorInput';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import { INVITATION_LABELS, type InvitationLabels, invitationLanguage } from '@/lib/invitation/labels';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import type { ImageRef, TextStyle } from '@/lib/invitation/primitives';
import type { RsvpSender } from '@/lib/invitation/rsvp';
import type { InvitationRsvpState } from '@/lib/invitation/rsvpSessions';
import type { SectionHinter } from '@/lib/invitation/sectionHints';
import { type Graduate, type InvitationSection, isSaveMyDateSectionType } from '@/lib/invitation/sections';
import type { TextRenderer } from '@/lib/invitation/textEditing';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { PHOTO_SHAPES } from '@/lib/invitation/theme';
import { contrastOn, readableShade, readableTextOn } from '@/lib/pageTone';

// Pure rules the invitation renderer follows. Each one is ported from the old
// renderer (save-my-date public/legacy) and keeps its behaviour exactly, so
// converted invitations look the same.

export type MediaResolver = (mediaId: string) => string | undefined;

export type RenderContext = {
    theme: ThemeDesign;
    media: MediaResolver;
    titleFont: string;
    bodyFont: string;
    buttonFont?: string;
    textColor: string;
    // The customizable feed's one background colour (overrides.backgroundColor). Every section shows it instead of
    // its own background.
    backgroundColor?: string;
    // The customizable feed draws the theme's content background behind the whole page (lib/feedPageBackdrop.ts):
    // sections left on the "auto" background show the page through.
    pageBackdrop?: boolean;
    // The theme's text colour, while textColor is another one that reads on the feed's page: text on a section's own
    // background starts from it.
    themeTextColor?: string;
    // The host picked the text colour: it stays on any background.
    hostTextColor?: boolean;
    // The customizable feed lets a Save my date section keep a colour of its own (KAN-269), over the page's. The feed
    // draws colours only (KAN-327): no photo or theme picture behind a section, whatever the section has stored.
    ownBackgrounds?: boolean;
    // The customizable feed draws every text centred: its toolbar has no alignment (spec item 9).
    centerText?: boolean;
    // The customizable feed draws every section at the height the host gave it (KAN-340), not only photos and the footer.
    savedHeights?: boolean;
    // A font pairing (the theme's, or the host's merged into it: lib/invitation/hostTypography.ts) decides the font
    // of text that has none of its own.
    presetMode: boolean;
    // The date the countdown counts to: the first date section's, hidden or not; on the feed, the event's.
    eventIso?: string;
    // The customizable feed (KAN-293): Date, Countdown and Places read the event, whatever the sections hold. iso is
    // null while the event has no date.
    eventDetails?: { iso: string | null; places: readonly EventPlace[] };
    // The feed's Graduates cards read the cover's list (KAN-306).
    graduates?: readonly Graduate[];
    // Sections touching a transition's art.
    transitionAdjacent: ReadonlySet<string>;
    // Fixed labels in the invitation's own language.
    labels: InvitationLabels;
    // Sends an RSVP reply. Without one (the preview) the form shows its
    // success state and nothing is saved.
    sendRsvp?: RsvpSender;
    // The event's guest link, for the RSVP section's "Join the event" button (KAN-84). Only while the event's plan has
    // the wall and the link is active.
    joinUrl?: string;
    // Whether replies have closed, and the sessions the RSVP form asks about (KAN-297, KAN-298). Only the published
    // page knows; elsewhere the form is open and asks about none.
    rsvp?: InvitationRsvpState;
    // The editor draws every text so it can be typed in; guests get plain text.
    renderText?: TextRenderer;
    // The grey hint of an empty field, for the host only (KAN-294). Guests' pages have none.
    hint?: SectionHinter;
    // The editor's handles and arrows inside the invitation.
    canvasTools?: CanvasTools;
    // Under a schedule's rows, for the host only: where the event's sessions are set (KAN-326). Guests' pages have none.
    scheduleNote?: ScheduleNoter;
    // A new event's invitation on the feed draws the theme's own design (lib/feedThemeLook.ts). Absent everywhere else.
    themeLook?: ThemeLook;
    // In the theme look, a text colour as it reads on the section being drawn (sectionTextCtx).
    readable?: (color: string) => string;
    // The general invitation text a new event's guests read until the host writes one.
    readyText?: string;
};

export type ThemeSlot = 'top' | 'content' | 'extra';

// How light the picture of each theme background is.
export type SlotTones = Partial<Record<ThemeSlot, PhotoTone | null>>;

export type ThemeLook = {
    // The background of each section left on "auto", by section id.
    autoSlots: ReadonlyMap<string, ThemeSlot>;
    // The colour the theme writes in on each background, for text with none of its own.
    slotText: Partial<Record<ThemeSlot, string>>;
    // How light each background's picture is, from the server or else measured here (hooks/useThemeSlotTones.ts).
    slotTone?: SlotTones;
    // Some picture is still being measured.
    measuring?: boolean;
    // The look of an event without a theme (KAN-346).
    isDefault?: boolean;
    // The one colour everything stands on, in a design made of files (KAN-363).
    page?: string;
};

// What a schedule section draws under its rows for the host.
export type ScheduleNoter = (sectionId: string) => ReactNode;

const DEFAULT_TEXT_COLOR = '#2f2b2d';
export const DEFAULT_SECONDARY = '#efe7ec';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// A theme text colour that can't be read on the feed's background gives way to ink, white or black.
function textColorOn(background: string | PhotoTone | null | undefined, color: string): string {
    if (!background || !HEX_COLOR.test(color)) return color;
    return contrastOn(background, color) < MIN_INK_CONTRAST ? readableTextOn(background) : color;
}

// The invitation's text colour on a feed page of one colour or picture.
function pageTextColors(
    page: string | PhotoTone | null | undefined,
    hostText: string | undefined,
    themeText: string,
): Pick<RenderContext, 'textColor' | 'themeTextColor' | 'hostTextColor'> {
    if (hostText) return { textColor: hostText, hostTextColor: true };
    const textColor = textColorOn(page, themeText);
    return textColor === themeText ? { textColor } : { textColor, themeTextColor: themeText };
}

// The context of a feed drawn on a Save my date theme's backdrop. A picture ink reads on (or one not measured yet)
// keeps the theme's text colour.
export function onPageBackdrop(ctx: RenderContext, page: string | PhotoTone | null): RenderContext {
    const light = page !== null && typeof page !== 'string' && readableTextOn(page) === INK_COLOR;
    const text = pageTextColors(light ? null : page, ctx.hostTextColor ? ctx.textColor : undefined, ctx.themeTextColor ?? ctx.textColor);
    return { ...ctx, ...text, pageBackdrop: true };
}

export function buildRenderContext(
    document: InvitationDocument,
    theme: ThemeDesign,
    media: MediaResolver,
    sendRsvp?: RsvpSender,
): RenderContext {
    const dateSection = document.sections.find((section) => section.type === 'date');
    const backgroundColor = document.overrides.backgroundColor;
    const themeText = theme.colors.text ?? DEFAULT_TEXT_COLOR;
    const hostText = document.overrides.textColor;
    return {
        theme,
        media,
        titleFont: theme.fonts.title,
        bodyFont: theme.fonts.body,
        buttonFont: theme.fonts.button,
        ...pageTextColors(backgroundColor, hostText, themeText),
        backgroundColor,
        presetMode: Boolean(theme.typographyPresetId),
        eventIso: dateSection?.type === 'date' ? dateSection.data.iso : undefined,
        transitionAdjacent: transitionAdjacentIds(document.sections),
        labels: INVITATION_LABELS[invitationLanguage(document)],
        sendRsvp,
    };
}

const PHOTO_SHAPE_CSS: Record<(typeof PHOTO_SHAPES)[number], { ratio: string; radius: string; clip?: string }> = {
    square: { ratio: '1/1', radius: '4px' },
    portrait: { ratio: '3/4', radius: '4px' },
    landscape: { ratio: '4/3', radius: '4px' },
    circle: { ratio: '1/1', radius: '50%' },
    rounded: { ratio: '370/300', radius: '18px' },
    oval: { ratio: '4/3', radius: '50%' },
    arch: { ratio: '3/4', radius: '999px 999px 0 0' },
    extraRounded: { ratio: '370/300', radius: '40px' },
    hexagon: { ratio: '1/1', radius: '0', clip: 'polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%)' },
    diamond: { ratio: '1/1', radius: '0', clip: 'polygon(50% 0%,100% 50%,50% 100%,0% 50%)' },
    octagon: { ratio: '1/1', radius: '0', clip: 'polygon(30% 0%,70% 0%,100% 30%,100% 70%,70% 100%,30% 100%,0% 70%,0% 30%)' },
    teardrop: { ratio: '1/1', radius: '50% 50% 50% 0' },
    blob: { ratio: '1/1', radius: '62% 38% 35% 65% / 58% 42% 58% 42%' },
};

// In the theme look, the theme's button colour in the closest shade its own text reads on.
function buttonColor(bg: string, text: string, ctx: RenderContext): string {
    return ctx.themeLook ? shadeOn(text, bg) : bg;
}

// The CSS variables the whole invitation reads (old setThemeVars).
export function themeCssVars(ctx: RenderContext): CSSProperties {
    const { colors, photoShape } = ctx.theme;
    const shape = PHOTO_SHAPE_CSS[photoShape];
    const vars: Record<string, string> = {
        '--primary': colors.primary,
        '--secondary': colors.secondary,
        '--title-font': ctx.titleFont,
        '--body-font': ctx.bodyFont,
        '--site-text': ctx.textColor,
        '--site-muted': ctx.textColor,
        '--family-photo-ratio': shape.ratio,
        '--family-photo-radius': shape.radius,
        '--family-photo-clip': shape.clip ?? 'none',
    };
    const buttonBg = colors.buttonBg ?? (ctx.themeLook ? colors.primary : undefined);
    const buttonText = colors.buttonText ?? buttonTextOn(colors.buttonBg ?? colors.primary);
    if (buttonBg) vars['--btn-bg'] = buttonColor(buttonBg, buttonText, ctx);
    vars['--btn-text'] = buttonText;
    if (ctx.buttonFont) vars['--btn-font'] = ctx.buttonFont;
    return vars as CSSProperties;
}

export function resolveImage(ref: ImageRef | undefined, ctx: Pick<RenderContext, 'theme' | 'media'>): string | undefined {
    if (!ref) return undefined;
    if (ref.source === 'media' || ref.source === 'event') return ctx.media(ref.mediaId);
    const asset = ctx.theme.elements.find((element) => element.id === ref.assetId);
    return asset ? ctx.media(asset.image.mediaId) : undefined;
}

// The admin's name for a theme asset, used as its alt text.
export function themeAssetName(ref: ImageRef, ctx: RenderContext): string | undefined {
    if (ref.source !== 'theme') return undefined;
    return ctx.theme.elements.find((element) => element.id === ref.assetId)?.name || undefined;
}

// On a feed page that draws the theme's background itself, every section shows the page: the page has
// one background, whatever background a section has stored.
function showsPage(ctx: RenderContext): boolean {
    return Boolean(ctx.pageBackdrop);
}

// The theme background a section uses: its own pick, or top/content
// alternating by position. `index` counts hidden sections too. On the feed's
// themed page, every section sits on the page's content background.
function themeSlot(section: InvitationSection, index: number, ctx: RenderContext): ThemeSlot {
    if (showsPage(ctx)) return 'content';
    const { background } = section.style;
    if (background.kind === 'theme' && background.slot !== 'auto') return background.slot;
    if (section.type === 'top') return 'top';
    const resolved = ctx.themeLook?.autoSlots.get(section.id);
    if (resolved) return resolved;
    return index % 2 ? 'content' : 'top';
}

// The feed draws colours only (KAN-327).
function colorsOnly(ctx: RenderContext): boolean {
    return Boolean(ctx.ownBackgrounds || ctx.pageBackdrop);
}

// On the feed, the colour the host gave a Save my date section. A photo saved before KAN-327 isn't drawn: the
// section shows the feed's colour instead. None while the sheet's colour controls are off (lib/feedColorControls.ts).
function ownColor(section: InvitationSection, ctx: RenderContext): string | undefined {
    if (!FEED_SECTION_COLORS || !ctx.ownBackgrounds || !isSaveMyDateSectionType(section.type)) return undefined;
    const { background } = section.style;
    return background.kind === 'color' ? colorInputValue(background.color, '') || undefined : undefined;
}

function photoBackground(url: string): SectionBackground {
    return {
        style: { backgroundImage: cssUrl(url), backgroundSize: 'cover', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' },
        hasThemeImage: false,
    };
}

// The colour of a theme background with no picture.
function alternatingColor(section: InvitationSection, index: number, ctx: RenderContext): string {
    const second = ctx.themeLook ? themeSlot(section, index, ctx) === 'content' : index % 2;
    return second ? ctx.theme.colors.secondary || DEFAULT_SECONDARY : '#ffffff';
}

// The section stores a colour. In the theme look a feed block saved without a look of its own ("transparent") has none:
// it takes the theme's background like the others.
function storesColor({ style: { background } }: InvitationSection, ctx: RenderContext): boolean {
    return background.kind === 'color' && !(ctx.themeLook && background.color === 'transparent');
}

export type SectionBackground = { style: CSSProperties; hasThemeImage: boolean };

export function sectionBackground(section: InvitationSection, index: number, ctx: RenderContext): SectionBackground {
    const own = ownColor(section, ctx);
    if (own) return { style: { background: own }, hasThemeImage: false };
    if (ctx.backgroundColor) return { style: { background: ctx.backgroundColor }, hasThemeImage: false };
    if (showsPage(ctx)) return { style: { background: 'transparent' }, hasThemeImage: false };
    const { background } = section.style;
    if (background.kind === 'color' && storesColor(section, ctx)) {
        return { style: { background: background.color || ctx.theme.colors.secondary }, hasThemeImage: false };
    }
    if (background.kind === 'image' && !colorsOnly(ctx)) {
        const url = resolveImage(background.image, ctx);
        if (url) return photoBackground(url);
    }
    const slot = ctx.theme.backgrounds[themeSlot(section, index, ctx)];
    const desktop = slot.desktop ? ctx.media(slot.desktop.mediaId) : undefined;
    const mobile = slot.mobile ? ctx.media(slot.mobile.mediaId) : undefined;
    const desktopSrc = desktop ?? mobile;
    if (!desktopSrc || colorsOnly(ctx)) return { style: { background: alternatingColor(section, index, ctx) }, hasThemeImage: false };

    const vars = { '--smd-bg-desktop': cssUrl(desktopSrc), '--smd-bg-mobile': cssUrl(mobile ?? desktopSrc) };
    return { style: { ...vars, ...themeBackgroundPresentation(slot) } as CSSProperties, hasThemeImage: true };
}

export function themeBackgroundPresentation(slot: ThemeDesign['backgrounds']['top']): CSSProperties {
    if (slot.stableRepeat) return { backgroundSize: '100% auto', backgroundRepeat: 'repeat-y', backgroundPosition: 'center top' };
    if (slot.mode === 'repeat' || slot.mode === 'texture') {
        return { backgroundSize: 'var(--smd-bg-tile-size) auto', backgroundRepeat: 'repeat', backgroundPosition: 'center top' };
    }
    return { backgroundSize: 'cover', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' };
}

export function cssUrl(url: string): string {
    return `url("${url.replace(/["\\\n\r]/g, (char) => encodeURIComponent(char))}")`;
}

// The photo a section shows behind its text on a wide and on a narrow
// invitation: the host's photo, or the theme background's desktop and mobile
// images, picked the same way sectionBackground picks them. None on the feed.
export type SectionPhotos = { desktop: string; mobile: string };

export function sectionBackgroundPhotos(section: InvitationSection, index: number, ctx: RenderContext): SectionPhotos | undefined {
    if (colorsOnly(ctx) || ctx.backgroundColor) return undefined;
    const { background } = section.style;
    if (storesColor(section, ctx)) return undefined;
    if (background.kind === 'image') {
        const url = resolveImage(background.image, ctx);
        if (url) return { desktop: url, mobile: url };
    }
    const slot = ctx.theme.backgrounds[themeSlot(section, index, ctx)];
    const desktop = slot.desktop ? ctx.media(slot.desktop.mediaId) : undefined;
    const mobile = slot.mobile ? ctx.media(slot.mobile.mediaId) : undefined;
    const wide = desktop ?? mobile;
    return wide ? { desktop: wide, mobile: mobile ?? wide } : undefined;
}

// tone: how light the photos are, where that is already known.
export type SectionPhotoTint = { photos: SectionPhotos; textColor: string; tone?: PhotoTone };

// The colour of text with none of its own, on the page or on the section's own colour.
function sectionTextColor(own: string | undefined, ctx: RenderContext): string {
    if (!own || ctx.hostTextColor) return ctx.textColor;
    return textColorOn(own, ctx.themeTextColor ?? ctx.textColor);
}

// The colour the theme itself writes in on the section's background, when that is one of the theme's.
function slotTextColor(section: InvitationSection, index: number, ctx: RenderContext): string | undefined {
    if (storesColor(section, ctx) || section.style.background.kind === 'image') return undefined;
    return ctx.themeLook?.slotText[themeSlot(section, index, ctx)];
}

// What the theme look draws behind the section: a colour, or how light the theme's picture is. None for the host's own
// photo (the tint takes over, sectionPhotoTint) and for a picture not measured yet.
function themeLookSurface(section: InvitationSection, index: number, ctx: RenderContext): string | PhotoTone | undefined {
    if (ctx.themeLook?.page) return ctx.themeLook.page;
    const color = solidBackgroundColor(section, index, ctx);
    if (color) return color;
    if (section.style.background.kind === 'image') return undefined;
    return ctx.themeLook?.slotTone?.[themeSlot(section, index, ctx)] ?? undefined;
}

// A theme's colour on what is behind it: the closest shade that reads.
export function shadeOn(surface: string | PhotoTone, color: string): string {
    const unknown = !HEX_COLOR.test(color) || (typeof surface === 'string' && !HEX_COLOR.test(surface));
    return unknown ? color : readableShade(surface, color);
}

// Under this a colour is too far from reading to be shaded: a pale yellow would turn olive.
const SHADEABLE_CONTRAST = 2;

// In the theme look every text on a section, the designer's colours included, is drawn in a shade that reads on the
// section's own background; one far too weak for it takes the colour the theme writes in there. The host's text colour
// stays as picked. Everywhere else the context is unchanged.
export function sectionTextCtx(section: InvitationSection, index: number, ctx: RenderContext): RenderContext {
    if (!ctx.themeLook || ctx.hostTextColor) return ctx;
    const surface = themeLookSurface(section, index, ctx);
    if (surface === undefined) return ctx;
    const main = slotTextColor(section, index, ctx) ?? ctx.textColor;
    const isWeak = (color: string) => HEX_COLOR.test(color) && contrastOn(surface, color) < SHADEABLE_CONTRAST;
    return { ...ctx, readable: (color) => shadeOn(surface, isWeak(color) ? main : color) };
}

// The colour the theme writes in on the section's background, in the shade that reads there.
function themeLookTextColor(section: InvitationSection, index: number, ctx: RenderContext): string {
    if (ctx.hostTextColor) return ctx.textColor;
    const color = slotTextColor(section, index, ctx) ?? ctx.textColor;
    return sectionTextCtx(section, index, ctx).readable?.(color) ?? color;
}

// What the browser needs to keep text on a photo readable: the photos, how light they are if known, and the
// colour of text that has none of its own. A host who picked the text
// contrast by hand gets no tint, and a photo section's photo is its content,
// not a background. A new event's invitation tints the theme's own picture only
// where no shade of its text reads (sectionTextCtx).
export function sectionPhotoTint(section: InvitationSection, index: number, ctx: RenderContext): SectionPhotoTint | undefined {
    if (section.style.textContrast !== 'auto' || section.type === 'photo') return undefined;
    const surface = ctx.themeLook && themeLookSurface(section, index, ctx);
    if (ctx.themeLook && !ctx.hostTextColor && section.style.background.kind !== 'image') {
        if (!surface || contrastOn(surface, themeLookTextColor(section, index, ctx)) >= MIN_INK_CONTRAST) return undefined;
    }
    const tone = typeof surface === 'object' ? surface : undefined;
    const photos = sectionBackgroundPhotos(section, index, ctx);
    return photos ? { photos, textColor: ctx.themeLook ? themeLookTextColor(section, index, ctx) : ctx.textColor, tone } : undefined;
}

// A solid colour behind a Save my date invitation's section, or '' when it shows an image.
function solidBackgroundColor(section: InvitationSection, index: number, ctx: RenderContext): string {
    const { background } = section.style;
    if (background.kind === 'color' && storesColor(section, ctx)) return background.color || ctx.theme.colors.secondary || DEFAULT_SECONDARY;
    if (background.kind === 'image') return '';
    const slot = ctx.theme.backgrounds[themeSlot(section, index, ctx)];
    if (slot.desktop || slot.mobile) return '';
    return alternatingColor(section, index, ctx);
}

export function isDarkColor(hex: string): boolean {
    const raw = hex.trim().replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return false;
    const [r, g, b] = [0, 2, 4].map((at) => {
        const channel = parseInt(raw.slice(at, at + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.24;
}

export type TextContrast = 'normal' | 'light' | 'base';

// Automatic contrast only steps in on a reliably dark, solid background.
export function sectionTextContrast(section: InvitationSection, index: number, ctx: RenderContext): TextContrast {
    const manual = section.style.textContrast;
    if (manual === 'light' || manual === 'base') return manual;
    // On the feed the text colour itself follows the background (sectionTextColor).
    if (!ctx.theme.autoTextContrast || ctx.ownBackgrounds || ctx.backgroundColor || showsPage(ctx)) return 'normal';
    const color = solidBackgroundColor(section, index, ctx);
    return color && isDarkColor(color) ? 'light' : 'normal';
}

export function resolveTextColor(contrast: TextContrast, explicit: string | undefined, ctx: RenderContext): string | undefined {
    if (contrast === 'light') return '#ffffff';
    if (contrast === 'base') return ctx.textColor;
    if (!explicit) return undefined;
    return ctx.readable?.(explicit) ?? explicit;
}

export type SectionTransitionArt = { name: string; edge: 'top' | 'bottom'; desktop: string; mobile?: string };

export function sectionTransitionArt(section: InvitationSection, ctx: RenderContext): SectionTransitionArt | undefined {
    const { transition } = section.style;
    if (!transition) return undefined;
    const asset = ctx.theme.transitions.find((item) => item.id === transition.assetId);
    const desktop = asset && ctx.media(asset.desktop.mediaId);
    if (!asset || !desktop) return undefined;
    const mobile = asset.mobile && ctx.media(asset.mobile.mediaId);
    return { name: asset.name, edge: transition.edge, desktop, mobile: mobile || undefined };
}

// Sections touching a transition's art: its own, and the neighbour its art hangs
// over. Hidden sections count, as they did in the old renderer.
export function transitionAdjacentIds(sections: InvitationSection[]): ReadonlySet<string> {
    return new Set(
        sections
            .filter((section, index) => {
                const previous = sections[index - 1]?.style.transition;
                const next = sections[index + 1]?.style.transition;
                return Boolean(section.style.transition) || previous?.edge === 'bottom' || next?.edge === 'top';
            })
            .map((section) => section.id),
    );
}

export type SectionShell = {
    className: string;
    style: CSSProperties;
    contrast: TextContrast;
    effect?: SectionEffect;
    // What an effect's own layer paints; the section keeps it too, underneath.
    effectBackground: SectionBackground;
    transition?: SectionTransitionArt;
};

export const KEEPS_SAVED_HEIGHT: ReadonlySet<InvitationSection['type']> = new Set(['photo', 'photoFrame', 'footer']);

// Closer to white than to ink: the cards on such a section's background go dark (feedLayout.css).
function isLightText(color: string): boolean {
    return contrastOn(color, '#FFFFFF') < contrastOn(color, INK_COLOR);
}

// The <section> around every section type (old sectionHtml).
export function sectionShell(section: InvitationSection, index: number, ctx: RenderContext): SectionShell {
    const contrast = sectionTextContrast(section, index, ctx);
    const background = sectionBackground(section, index, ctx);
    const effect = activeEffect(section.style);
    const surface = effect && revealsBackground(effect.type) ? { style: { background: 'transparent' }, hasThemeImage: false } : background;
    const look = ctx.themeLook && themeLookTextColor(section, index, ctx);
    const textColor = look ?? sectionTextColor(ownColor(section, ctx), ctx);
    const baseText = resolveTextColor(contrast, textColor, ctx) || textColor;
    // The text changed colour to read here (the fills inside the section follow, invitation.css).
    const changed = contrast === 'normal' && !look && textColor !== (ctx.themeTextColor ?? ctx.textColor);
    const { minHeight, paddingY } = section.style;
    const style: Record<string, unknown> = {
        ...surface.style,
        color: baseText,
        '--site-text': baseText,
        '--site-muted': baseText,
    };
    // The countdown's numbers need almost the full width on phones.
    if (section.type === 'countdown') style['--section-side-pad-mobile'] = '4px';
    // The saved height and padding are editor aids: guests only see them where
    // they are part of the composition (old wedartStripEditingUI), and on the feed's Save my date blocks, whose height
    // the host sets (KAN-340). The feed's own blocks (the cover) have no height bar: a height a theme switch once gave
    // them stays unseen.
    const feedHeight = (ctx.savedHeights || ctx.canvasTools?.savedHeights) && isSaveMyDateSectionType(section.type);
    if (KEEPS_SAVED_HEIGHT.has(section.type) || feedHeight) {
        if (minHeight) style.minHeight = `${minHeight}px`;
        if (paddingY !== undefined) {
            style.paddingTop = `${paddingY}px`;
            style.paddingBottom = `${paddingY}px`;
        }
    }
    const className = [
        'section',
        section.type === 'footer' && 'footer',
        section.type === 'photo' && 'photo-section',
        section.type === 'photoFrame' && 'photo-frame',
        surface.hasThemeImage && 'has-theme-bg',
        contrast === 'light' && 'wedart-text-contrast-light',
        changed && 'smd-page-text',
        changed && textColor === '#FFFFFF' && 'smd-page-text-light',
        look && isLightText(baseText) && 'smd-light-text',
        ctx.transitionAdjacent.has(section.id) && 'wedart-transition-adjacent',
        effect && 'wedart-bg-effect-active',
    ]
        .filter(Boolean)
        .join(' ');
    return {
        className,
        style: style as CSSProperties,
        contrast,
        effect,
        effectBackground: background,
        transition: sectionTransitionArt(section, ctx),
    };
}

// Base width of a theme's top illustration, before its own scale.
export const MAIN_ART_BASE = 420;

// Theme art (main art, location icons) never outgrows its container.
export function artImageStyle(base: number, scale: number, isIcon = false): CSSProperties {
    const size = Math.round(base * scale);
    return { width: `min(${size}px, ${isIcon ? 60 : 94}%)`, maxWidth: 'none', height: 'auto', maxHeight: 'none' };
}

export function artAnimationClass(animation: string): string {
    return animation === 'none' ? '' : `wedart-anim-${animation}`;
}

// Goes on the element around a photo frame's .photo-frame-inner.
export function frameAnimationClass(animation: string): string {
    return animation === 'none' ? '' : `wedart-frame-anim-${animation}`;
}

export type TextRole = 'title' | 'body';

export function elementTextRole(role: 'title' | 'subtitle' | 'paragraph'): TextRole {
    return role === 'paragraph' ? 'body' : 'title';
}

export function resolveFont(font: string | undefined, role: TextRole, ctx: RenderContext): string {
    const presetFont = role === 'title' ? 'var(--title-font)' : 'var(--body-font)';
    if (font && font !== 'inherit') return font;
    return ctx.presetMode ? presetFont : 'inherit';
}

type TextCssOptions = {
    role: TextRole;
    contrast: TextContrast;
    // Added text elements default to 18px above; section fields to nothing.
    defaultMarginTop?: number;
};

// A theme pulls its own sample words together with negative margins. A new event's invitation keeps them only as far as
// the space texts have between them: more would draw a host's text over its neighbour.
const TIGHTEST_MARGIN = -14;

function themedMargin(margin: number | undefined, ctx: RenderContext): number | undefined {
    if (margin === undefined || !ctx.themeLook) return margin;
    return Math.max(margin, TIGHTEST_MARGIN);
}

export function textStyleCss(style: TextStyle, options: TextCssOptions, ctx: RenderContext): CSSProperties {
    const align = ctx.centerText ? 'center' : (style.align ?? 'center');
    const marginTop = themedMargin(style.marginTop, ctx) ?? options.defaultMarginTop;
    const marginBottom = themedMargin(style.marginBottom, ctx);
    const css: CSSProperties = {
        fontFamily: resolveFont(style.font, options.role, ctx),
        color: resolveTextColor(options.contrast, style.color, ctx),
        maxWidth: '100%',
        textAlign: align,
        marginLeft: align === 'left' ? 0 : 'auto',
        marginRight: align === 'right' ? 0 : 'auto',
    };
    if (style.size) css.fontSize = `${style.size}px`;
    if (marginTop !== undefined) css.marginTop = `${marginTop}px`;
    if (marginBottom !== undefined) css.marginBottom = `${marginBottom}px`;
    else if (options.defaultMarginTop !== undefined) css.marginBottom = 0;
    if (style.lineHeight) css.lineHeight = style.lineHeight;
    if (style.bold) css.fontWeight = 700;
    // Some fields are italic by default, so a host who turns italic off needs `normal`, not nothing.
    if (style.italic !== undefined) css.fontStyle = style.italic ? 'italic' : 'normal';
    if (style.letterSpacing !== undefined) css.letterSpacing = `${style.letterSpacing}px`;
    if (style.uppercase !== undefined) css.textTransform = style.uppercase ? 'uppercase' : 'none';
    return css;
}

// Custom sections split their elements into a full-width header and two
// columns around the column break; without a break everything stacks.
export type CustomLayout =
    | { columns: false; items: InvitationElement[] }
    | { columns: true; fullWidth: InvitationElement[]; left: InvitationElement[]; right: InvitationElement[] };

export function customSectionLayout(elements: InvitationElement[]): CustomLayout {
    const breakAt = elements.findIndex((element) => element.kind === 'columnBreak');
    if (breakAt < 0) return { columns: false, items: elements };
    const isFullWidth = (element: InvitationElement) => element.kind === 'text' && element.fullWidth === true;
    const inColumn = (element: InvitationElement) => element.kind !== 'columnBreak' && !isFullWidth(element);
    return {
        columns: true,
        fullWidth: elements.filter(isFullWidth),
        left: elements.slice(0, breakAt).filter(inColumn),
        right: elements.slice(breakAt + 1).filter(inColumn),
    };
}
