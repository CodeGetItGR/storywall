import { describe, expect, it } from 'vitest';

import { SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintDesignDocument, PrintItem } from '@/lib/printDesigns/document';
import { PRINT_LOOKS, STICKER_VARIANTS } from '@/lib/printDesigns/keys';
import { newPrintDocument } from '@/lib/printDesigns/newDocument';
import { PRINT_SIZE_KEYS, printSize } from '@/lib/printDesigns/printSpecs';
import { checkSafeArea } from '@/lib/printDesigns/safeArea';

const text = (id: string, x: number, y: number): PrintItem => ({
    id,
    type: 'text',
    x,
    y,
    w: 50,
    h: 10,
    rotation: 0,
    content: 'Hi',
    font: 'noto-sans',
    size: 5,
    color: 'ink',
    align: 'left',
    weight: 'regular',
});
const shape = (id: string, x: number, y: number, w = 50, h = 10): PrintItem => ({
    id,
    type: 'shape',
    shape: 'rect',
    x,
    y,
    w,
    h,
    rotation: 0,
    fill: 'ink',
    stroke: null,
    strokeWidth: 0,
});
const doc = (size: PrintDesignDocument['size'], product: PrintDesignDocument['product'], items: PrintItem[]): PrintDesignDocument => ({
    version: 1,
    product,
    size,
    look: 'plain',
    palette: 'navy',
    edited: true,
    graduates: SAMPLE_GRADUATES,
    items,
});

describe('checkSafeArea', () => {
    it('flags items past the safe line; only texts block', () => {
        const result = checkSafeArea(doc('poster-a3', 'poster', [text('in', 10, 10), text('out', 270, 10), shape('edge', -2, 100)]));
        expect(result.pastLine.sort()).toEqual(['edge', 'out']);
        expect(result.blockingText).toEqual(['out']);
    });

    it('ignores backgrounds that cover the whole trim, and hidden items', () => {
        const result = checkSafeArea(doc('poster-a3', 'poster', [shape('bg', -3, -3, 303, 426), { ...text('h', 280, 0), hidden: true }]));
        expect(result.pastLine).toEqual([]);
    });

    it("counts the roll-up's foot as outside", () => {
        const result = checkSafeArea(doc('rollup-85x200', 'rollup', [text('foot', 100, 1880)]));
        expect(result.blockingText).toEqual(['foot']);
    });

    it('uses the circle on round stickers', () => {
        const result = checkSafeArea(
            doc(
                'sticker-round-40',
                'stickers',
                [text('corner', 3, 3), text('centre', 10, 15)].map((t) => ({ ...t, w: 20, h: 8 })),
            ),
        );
        expect(result.blockingText).toEqual(['corner']);
    });

    it.each(PRINT_SIZE_KEYS)('flags nothing on a fresh %s template', (size) => {
        const variants = printSize(size).product === 'stickers' ? STICKER_VARIANTS : [undefined];
        for (const look of PRINT_LOOKS)
            for (const variant of variants) {
                const fresh = newPrintDocument({
                    size,
                    look,
                    variant,
                    palette: 'navy',
                    graduates: SAMPLE_GRADUATES.map(({ id, name, degree, university }) => ({ id, name, degree, university })),
                });
                expect({ look, variant, past: checkSafeArea(fresh).pastLine }).toEqual({ look, variant, past: [] });
            }
    });
});
