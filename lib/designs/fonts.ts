import { INVITATION_FONTS } from '@/lib/invitation/textEditing';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

// Built into the app for designs only (components/designs/designFonts.ts), so hosts don't find it in their list.
export const PLAYPEN_SANS = 'Playpen Sans';

// The server knows them from here (scripts/save-my-date/export-json-schema.ts).
export const BUILT_IN_FONTS: readonly string[] = [...INVITATION_FONTS.map(({ label }) => label), 'Source Serif Pro', PLAYPEN_SANS];

// The fonts a design names that nobody has: it would be drawn in another one.
export function unknownFonts({ title, body }: { title: string; body: string }, uploaded: readonly InvitationFontDto[]): string[] {
    const known = (name: string) => BUILT_IN_FONTS.includes(name) || uploaded.some(({ familyName }) => familyName === name);
    return [...new Set([title, body])].filter((name) => !known(name));
}

// A design's two fonts, as a theme names them.
export const designFonts = ({ title, body }: { title: string; body: string }, uploaded: readonly InvitationFontDto[] = []) => ({
    title: designFontFamily(title, uploaded),
    body: designFontFamily(body, uploaded),
});

// A design's font as CSS names it. next/font keeps each family's own name.
export function designFontFamily(name: string, uploaded: readonly InvitationFontDto[]): string {
    if (name === PLAYPEN_SANS) return `'${PLAYPEN_SANS}','${PLAYPEN_SANS} Fallback',sans-serif`;
    const builtIn = INVITATION_FONTS.find(({ label }) => label === name);
    if (builtIn) return builtIn.value;
    return `'${name}',${uploaded.find(({ familyName }) => familyName === name)?.fallback ?? 'serif'}`;
}
