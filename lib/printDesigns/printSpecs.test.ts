import { describe, expect, it } from 'vitest';

import {
    bleedRect,
    pageBox,
    PRINT_SIZE_KEYS,
    printSize,
    safeRect,
    sizesForProduct,
    sizesForShape,
    stickerSheetGrid,
} from '@/lib/printDesigns/printSpecs';

describe('printSpecs', () => {
    it('knows every size', () => {
        expect(PRINT_SIZE_KEYS).toHaveLength(9);
        expect(sizesForProduct('poster').map((s) => s.key)).toEqual(['poster-50x70', 'poster-a2', 'poster-a3']);
        expect(sizesForShape('round').map((s) => s.key)).toEqual(['sticker-round-40', 'sticker-round-60']);
    });

    it('builds a banner page: trim plus 20 mm bleed, no slug', () => {
        const box = pageBox(printSize('banner-200x100'));
        expect(box).toEqual({ width: 2040, height: 1040, trim: { x: 20, y: 20, w: 2000, h: 1000 } });
    });

    it('builds a poster page: trim plus 3 mm bleed plus a 10 mm slug for crop marks', () => {
        const box = pageBox(printSize('poster-a3'));
        expect(box).toEqual({ width: 323, height: 446, trim: { x: 13, y: 13, w: 297, h: 420 } });
    });

    it('takes the roll-up foot off the safe area', () => {
        expect(safeRect(printSize('rollup-85x200'))).toEqual({ x: 30, y: 30, w: 790, h: 1840 });
        expect(bleedRect(printSize('rollup-85x200'))).toEqual({ x: -20, y: -20, w: 890, h: 2040 });
    });

    it.each([
        ['sticker-round-40', 4, 6, 24],
        ['sticker-round-60', 3, 4, 12],
        ['sticker-square-50', 3, 5, 15],
    ] as const)('fits %s on an A4 sheet', (key, cols, rows, count) => {
        const grid = stickerSheetGrid(printSize(key));
        expect({ cols: grid.cols, rows: grid.rows, count: grid.count }).toEqual({ cols, rows, count });
        // Centred on the sheet.
        expect(grid.origin.x * 2 + grid.cols * grid.cell).toBeCloseTo(210);
        expect(grid.origin.y * 2 + grid.rows * grid.cell).toBeCloseTo(297);
    });
});
