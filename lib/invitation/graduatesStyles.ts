import { graduateHasContent } from '@/lib/invitation/listContent';
import type { ImageRef } from '@/lib/invitation/primitives';
import { type RenderContext, resolveImage } from '@/lib/invitation/render';
import type { Graduate, GraduatesStyle } from '@/lib/invitation/sections';

// The Graduates block's looks (KAN-302): which one a block draws, and the fixed parts of each.

export function graduatesStyleOf(data: { style?: GraduatesStyle }): GraduatesStyle {
    return data.style ?? 'plain';
}

const NO_GRADUATES: readonly Graduate[] = [];

// The graduates the cards show (KAN-306): the feed's cover list, else a list saved on the section before the list
// moved to the cover. The cards are read-only, so a graduate with nothing in it is left out in the editor too.
export function cardGraduates(section: { data: { graduates?: readonly Graduate[] } }, ctx: RenderContext): readonly Graduate[] {
    return (ctx.graduates ?? section.data.graduates ?? NO_GRADUATES).filter(graduateHasContent);
}

// A graduate's fun facts as a card shows them: the typed ones, in order (an added fact stays blank until typed).
export function shownFacts(graduate: Graduate): readonly string[] {
    return (graduate.facts ?? []).filter((fact) => fact.trim() !== '');
}

// The cards draw their texts and photos without the editor's tools: the host edits the list on the top and in the
// cover's settings.
export function graduateCardContext(ctx: RenderContext): RenderContext {
    return { ...ctx, renderText: undefined, canvasTools: undefined };
}

// Guests see a photo only when there is one; a host editing the feed also sees the empty
// shape, to add one.
export function showsGraduatePhoto(photo: ImageRef | undefined, ctx: RenderContext): boolean {
    return Boolean(resolveImage(photo, ctx) || ctx.canvasTools?.photo);
}

// The sticker kinds match the invitation labels that name them.
export type StickerKind = 'diploma' | 'books' | 'champagne' | 'star' | 'confetti';
export type StickerSpot = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type StickerPlacement = { kind: StickerKind; spot: StickerSpot; tilt: number };

// Around each photo, by the graduate's place in the list. Hosts can't move them.
export const STICKER_ARRANGEMENTS: readonly (readonly StickerPlacement[])[] = [
    [
        { kind: 'diploma', spot: 'top-right', tilt: 12 },
        { kind: 'star', spot: 'bottom-left', tilt: 18 },
    ],
    [
        { kind: 'books', spot: 'top-right', tilt: -8 },
        { kind: 'champagne', spot: 'bottom-left', tilt: -14 },
    ],
    [
        { kind: 'books', spot: 'top-left', tilt: 8 },
        { kind: 'star', spot: 'top-right', tilt: -10 },
        { kind: 'confetti', spot: 'bottom-right', tilt: 0 },
    ],
];

// Around the block's title.
export const TITLE_STICKERS: readonly StickerPlacement[] = [
    { kind: 'star', spot: 'top-left', tilt: -12 },
    { kind: 'confetti', spot: 'top-right', tilt: 0 },
];

export function stickerArrangement(index: number): readonly StickerPlacement[] {
    return STICKER_ARRANGEMENTS[index % STICKER_ARRANGEMENTS.length];
}

// A cover name shrinks to fit the card before it wraps: full size up to 12 letters, never
// below 60%.
const FULL_SIZE_LETTERS = 12;
const SMALLEST_NAME = 0.6;

export function coverNameScale(name: string): number {
    const letters = name.trim().length;
    if (letters <= FULL_SIZE_LETTERS) return 1;
    return Math.max(SMALLEST_NAME, Math.round((FULL_SIZE_LETTERS / letters) * 100) / 100);
}
