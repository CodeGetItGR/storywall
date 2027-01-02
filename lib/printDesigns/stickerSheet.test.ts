import { describe, expect, it } from 'vitest';

import { SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import { stickerSheetLayout } from '@/lib/printDesigns/stickerSheet';

const doc = (graduates = SAMPLE_GRADUATES): PrintDesignDocument => ({
    version: 1,
    product: 'stickers',
    size: 'sticker-round-60',
    look: 'plain',
    variant: 'photo',
    palette: 'navy',
    edited: false,
    graduates,
    items: [],
});

describe('stickerSheetLayout', () => {
    it('fills the cells with the ticked graduates in turn', () => {
        const sheet = stickerSheetLayout(doc());
        expect(sheet.cells).toHaveLength(12);
        expect(sheet.copies).toBe(5);
        expect(sheet.cells.map((c) => c.copy)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
    });

    it('places cells left to right, top to bottom, from the centred origin', () => {
        const { cells } = stickerSheetLayout(doc());
        expect(cells[1].x - cells[0].x).toBeCloseTo(66);
        expect(cells[3].y - cells[0].y).toBeCloseTo(66);
    });

    it('still fills the sheet with no ticked graduate', () => {
        const sheet = stickerSheetLayout(doc(SAMPLE_GRADUATES.map((g) => ({ ...g, ticked: false }))));
        expect(sheet.copies).toBe(1);
        expect(sheet.cells.every((c) => c.copy === 0)).toBe(true);
    });
});
