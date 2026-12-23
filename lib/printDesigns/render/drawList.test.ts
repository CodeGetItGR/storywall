import { describe, expect, it } from 'vitest';

import { SAMPLE_CONTEXT, SAMPLE_GRADUATES, SAMPLE_PHOTOS } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import type { FontMetrics } from '@/lib/printDesigns/fonts';
import { FIXED_PALETTES } from '@/lib/printDesigns/palettes';
import { type DrawContext, drawItems } from '@/lib/printDesigns/render/drawList';

const MONO: FontMetrics = { unitsPerEm: 1000, ascent: 900, descent: -300, capHeight: 700, advance: (t) => t.length * 500 };
const ctx: DrawContext = {
    palette: FIXED_PALETTES.navy,
    fonts: { 'noto-sans': { regular: MONO, bold: MONO } },
    photos: SAMPLE_PHOTOS,
    resolve: SAMPLE_CONTEXT,
};

const doc = (items: PrintDesignDocument['items']): PrintDesignDocument => ({
    version: 1,
    product: 'poster',
    size: 'poster-a3',
    look: 'plain',
    palette: 'navy',
    edited: false,
    graduates: SAMPLE_GRADUATES,
    items,
});
const box = { x: 10, y: 20, w: 100, h: 50, rotation: 0 };

describe('drawItems', () => {
    it('draws a shape in palette colours', () => {
        const [op] = drawItems(doc([{ id: 's', type: 'shape', shape: 'rect', ...box, fill: 'accent', stroke: null, strokeWidth: 0 }]), ctx);
        expect(op).toMatchObject({
            kind: 'path',
            itemId: 's',
            fill: FIXED_PALETTES.navy.accent,
            stroke: null,
            d: 'M0 0L100 0L100 50L0 50Z',
            m: [1, 0, 0, 1, 10, 20],
        });
    });

    it('draws a bound text with its resolved lines', () => {
        const [op] = drawItems(
            doc([
                {
                    id: 't',
                    type: 'text',
                    ...box,
                    content: { bind: 'graduate', slot: 0, field: 'name' },
                    font: 'noto-sans',
                    size: 7,
                    color: 'ink',
                    align: 'center',
                    weight: 'bold',
                },
            ]),
            ctx,
        );
        expect(op.kind).toBe('text');
        if (op.kind !== 'text') return;
        expect(op.lines.map((l) => l.text).join(' ')).toBe('Μαρία Παπαδοπούλου');
        expect(op.font).toBe('noto-sans');
    });

    it('joins letters and accents typed as two characters', () => {
        const [op] = drawItems(
            doc([
                {
                    id: 't',
                    type: 'text',
                    ...box,
                    content: 'Μαρία'.normalize('NFD'),
                    font: 'noto-sans',
                    size: 7,
                    color: 'ink',
                    align: 'left',
                    weight: 'regular',
                },
            ]),
            ctx,
        );
        expect(op).toMatchObject({ kind: 'text', lines: [{ text: 'Μαρία'.normalize('NFC') }] });
    });

    it('falls back to the default font when a font is not loaded', () => {
        const [op] = drawItems(
            doc([{ id: 't', type: 'text', ...box, content: 'Hi', font: 'gfs-didot', size: 7, color: 'ink', align: 'left', weight: 'regular' }]),
            ctx,
        );
        expect(op).toMatchObject({ kind: 'text', font: 'noto-sans' });
    });

    it('draws a photo clipped to its frame with the stored orientation', () => {
        const [op] = drawItems(
            doc([{ id: 'p', type: 'photo', ...box, frame: 'circle', source: { kind: 'media', mediaId: 'm4' }, crop: { zoom: 1, cx: 0.5, cy: 0.5 } }]),
            ctx,
        );
        expect(op).toMatchObject({ kind: 'image', photo: 'media:m4', orientation: 6 });
        if (op.kind !== 'image') return;
        // Portrait upright (3000 × 4000) covering a 100 × 50 window: full width.
        expect(op.box.w).toBeCloseTo(100);
        expect(op.box.h).toBeCloseTo(133.333, 2);
    });

    it('draws the polaroid paper under the photo', () => {
        const ops = drawItems(
            doc([
                {
                    id: 'p',
                    type: 'photo',
                    ...box,
                    h: 118,
                    frame: 'polaroid',
                    source: { kind: 'media', mediaId: 'm1' },
                    crop: { zoom: 1, cx: 0.5, cy: 0.5 },
                },
            ]),
            ctx,
        );
        expect(ops.map((o) => o.kind)).toEqual(['path', 'image']);
        expect(ops[0]).toMatchObject({ fill: '#ffffff' });
    });

    it('skips hidden and unused items, and empty frames unless placeholders are on', () => {
        const items: PrintDesignDocument['items'] = [
            { id: 'h', type: 'shape', shape: 'rect', ...box, hidden: true, fill: 'ink', stroke: null, strokeWidth: 0 },
            {
                id: 'u',
                type: 'text',
                ...box,
                content: { bind: 'graduate', slot: 8, field: 'name' },
                font: 'noto-sans',
                size: 7,
                color: 'ink',
                align: 'left',
                weight: 'regular',
            },
            { id: 'e', type: 'photo', ...box, frame: 'rect', source: null, crop: { zoom: 1, cx: 0.5, cy: 0.5 } },
        ];
        expect(drawItems(doc(items), ctx)).toEqual([]);
        expect(drawItems(doc(items), { ...ctx, placeholders: true }).map((o) => o.itemId)).toEqual(['e']);
    });

    it('draws a decoration: die-cut outline under each outlined path', () => {
        const ops = drawItems(doc([{ id: 'd', type: 'decoration', ...box, kind: 'star', color: 'accent' }]), ctx);
        expect(ops).toHaveLength(2);
        expect(ops[0]).toMatchObject({ kind: 'path', stroke: '#ffffff', fill: null, lineJoin: 'round' });
    });
});
