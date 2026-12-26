import type { Draft } from 'immer';

import type { InvitationDocument } from '@/lib/invitation/document';
import { invitationLongDate, invitationLongDateOf } from '@/lib/invitation/sharePreview';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { clearSectionFontOverrides, type TypographyPresetOption } from '@/lib/invitation/themeEditing';

// A host's font pairing (KAN-338). The invitation stores only the pairing's id; its fonts come from the
// pairings offered for the event type. One that is hidden or deleted later leaves the theme's own fonts.

// The pairing the invitation names, if it is still offered.
export function hostTypographyPreset(document: InvitationDocument, presets: readonly TypographyPresetOption[]): TypographyPresetOption | undefined {
    const id = document.overrides.typographyPresetId;
    return id ? presets.find((preset) => preset.id === id) : undefined;
}

// The theme as the invitation shows it: the pairing's fonts are the title, body and button fonts, and the
// texts with no font of their own follow them.
export function themeWithHostTypography(theme: ThemeDesign, preset: TypographyPresetOption | undefined): ThemeDesign {
    if (!preset) return theme;
    const fonts: ThemeDesign['fonts'] = { title: preset.titleFont, body: preset.bodyFont };
    if (preset.buttonFont) fonts.button = preset.buttonFont;
    return { ...theme, fonts, typographyPresetId: preset.id };
}

// The theme with the host's pairing, when the invitation names one that is still offered.
export function hostTypographyTheme(document: InvitationDocument, theme: ThemeDesign, presets: readonly TypographyPresetOption[]): ThemeDesign {
    return themeWithHostTypography(theme, hostTypographyPreset(document, presets));
}

// Picking a pairing changes the whole invitation: the fonts set on single texts go (sizes, colours and the
// rest stay). One undo step brings them back.
export function applyHostTypographyPreset(document: Draft<InvitationDocument>, presetId: string) {
    document.overrides.typographyPresetId = presetId;
    clearSectionFontOverrides(document.sections);
}

// What each pairing is drawn on in the picker: the invitation's own title (the names on its top section) and date.
export function typographyPreviewCopy(document: InvitationDocument): { title: string | null; body: string | null } {
    return { title: topTitle(document), body: invitationLongDate(document) };
}

// What each pairing is drawn on in the feed's Theme sheet: the event's title, as the cover shows it, and its date.
export function feedTypographyPreviewCopy(title: string | null | undefined, iso: string | null, lang: 'el' | 'en'): { title: string | null; body: string | null } {
    return { title: title?.trim() || null, body: iso ? invitationLongDateOf(iso, lang) : null };
}

// The first title text on the visible top section, on one line.
function topTitle(document: InvitationDocument): string | null {
    const top = document.sections.find((section) => section.type === 'top' && section.visible);
    if (top?.type !== 'top') return null;
    for (const element of top.elements) {
        if (element.kind !== 'text' || element.role !== 'title') continue;
        const text = element.text.replace(/\s+/g, ' ').trim();
        if (text) return text;
    }
    return null;
}
