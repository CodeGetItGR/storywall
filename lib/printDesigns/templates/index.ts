import type { PrintItem } from '@/lib/printDesigns/document';
import type { DecorationKind, FontKey, PhotoFrame, PrintLook, StickerVariant } from '@/lib/printDesigns/keys';
import type { PrintSizeSpec, Rect } from '@/lib/printDesigns/printSpecs';
import { blankLook } from '@/lib/printDesigns/templates/blank';
import { capLook } from '@/lib/printDesigns/templates/cap';
import { coverLook } from '@/lib/printDesigns/templates/cover';
import { cellRects, fitGroup, headerAndGrid, rowsForShape } from '@/lib/printDesigns/templates/layout';
import { background } from '@/lib/printDesigns/templates/parts';
import { plainLook } from '@/lib/printDesigns/templates/plain';
import { polaroidsLook } from '@/lib/printDesigns/templates/polaroids';
import { stickersLook } from '@/lib/printDesigns/templates/stickers';
import { stickerItems } from '@/lib/printDesigns/templates/stickerTemplates';

export type LookRecipe = {
    stickerFrame: PhotoFrame;
    stickerDecoration?: DecorationKind;
    headerFont: FontKey;
    header: (header: Rect) => PrintItem[];
    // `index`: the graduate's place among the ticked ones (cap side, sticker arrangement, tilt).
    cell: (cell: Rect, slot: number | 'each', index: number) => PrintItem[];
};

export const LOOKS: Record<PrintLook, LookRecipe> = {
    plain: plainLook,
    cap: capLook,
    stickers: stickersLook,
    polaroids: polaroidsLook,
    cover: coverLook,
    blank: blankLook,
};

// Items that run into the bleed on purpose; the safe-line checks skip them.
export const FULL_BLEED_IDS: ReadonlySet<string> = new Set(['bg', 'bleed-photo', 'name-band']);

export type TemplateInput = { look: PrintLook; spec: PrintSizeSpec; variant?: StickerVariant; ticked: number };

// (look, shape, variant, ticked count) → items, back to front (spec §6.2).
export function buildTemplate({ look, spec, variant, ticked }: TemplateInput): PrintItem[] {
    const recipe = LOOKS[look];
    const items: PrintItem[] = [background(spec)];
    if (look === 'blank') return items;
    if (spec.product === 'stickers') return [...items, ...stickerItems(recipe, spec, variant ?? 'photo')];
    const { header, grid } = headerAndGrid(spec);
    items.push(...recipe.header(header));
    const cells = cellRects(grid, rowsForShape(spec.shape, ticked));
    cells.forEach((cell, i) => items.push(...fitGroup(recipe.cell(cell, i, i), cell)));
    return items;
}

// One graduate's group sized like the template's cell for `ticked` graduates, for adding someone to an
// edited design (spec §6.2). Placed at (0, 0); reflow moves it.
export function groupForGraduate(look: PrintLook, spec: PrintSizeSpec, ticked: number, slot: number, index: number): PrintItem[] {
    const { grid } = headerAndGrid(spec);
    const [first] = cellRects(grid, rowsForShape(spec.shape, Math.max(1, ticked)));
    const cell = { ...first, x: 0, y: 0 };
    return fitGroup(LOOKS[look].cell(cell, slot, index), cell);
}
