// The openings an invitation can arrive in (docs/superpowers/specs/2026-12-25-invitation-openings-design.md). Adding one:
// its id here, its name under InvitationOpening.names, and its component in lib/openings/registry.ts.
export const OPENING_IDS = ['envelope', 'doors', 'bow', 'glass'] as const;
export type OpeningId = (typeof OPENING_IDS)[number];

// What a layout saves when its host wants none.
export const NO_OPENING = 'none';
// What a host picks from, in this order.
export type OpeningChoice = OpeningId | typeof NO_OPENING;
export const OPENING_CHOICES: OpeningChoice[] = [...OPENING_IDS, NO_OPENING];
export const DEFAULT_OPENING: OpeningId = 'envelope';

// Events created from this moment on arrive in an envelope. Move it to the release day in the release, with
// EVERY_SECTION_SINCE and never before it: the signed-out page only gets the creation date of events newer than that.
export const OPENING_SINCE = '2026-12-25T00:00:00Z';

export function isOpeningId(value: string): value is OpeningId {
    return (OPENING_IDS as readonly string[]).includes(value);
}

// saved: the host's choice (overrides.opening), or null. One from a newer version of the app gets the envelope.
export function openingOf(saved: string | null, createdAt: string | null): OpeningId | null {
    if (saved === NO_OPENING) return null;
    if (saved !== null) return isOpeningId(saved) ? saved : DEFAULT_OPENING;
    return Date.parse(createdAt ?? '') >= Date.parse(OPENING_SINCE) ? DEFAULT_OPENING : null;
}
