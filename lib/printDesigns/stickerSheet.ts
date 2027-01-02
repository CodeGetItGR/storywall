import { tickedGraduates } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import { printSize, stickerSheetGrid } from '@/lib/printDesigns/printSpecs';

// `copy` is the sticker drawing a cell shows: the eachIndex for slot 'each' bindings.
export type StickerCell = { x: number; y: number; copy: number };
export type StickerSheet = { cell: number; copies: number; cells: StickerCell[] };

export function stickerSheetLayout(doc: PrintDesignDocument): StickerSheet {
    const grid = stickerSheetGrid(printSize(doc.size));
    const copies = Math.max(1, tickedGraduates(doc).length);
    const cells = Array.from({ length: grid.count }, (_, k) => ({
        x: grid.origin.x + (k % grid.cols) * grid.cell,
        y: grid.origin.y + Math.floor(k / grid.cols) * grid.cell,
        copy: k % copies,
    }));
    return { cell: grid.cell, copies, cells };
}
