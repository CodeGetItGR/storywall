import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { type PrintDesignDocument, printDesignDocumentSchema } from '@/lib/printDesigns/document';

const BASE: PrintDesignDocument = {
    version: 1,
    product: 'banner',
    size: 'banner-200x100',
    look: 'cap',
    palette: 'event',
    edited: false,
    graduates: [{ id: 'g1', ticked: true, name: 'Μαρία', degree: 'Νομική', university: 'ΕΚΠΑ' }],
    items: [
        {
            id: 'bg',
            type: 'shape',
            shape: 'rect',
            x: -20,
            y: -20,
            w: 2040,
            h: 1040,
            rotation: 0,
            locked: true,
            fill: 'background',
            stroke: null,
            strokeWidth: 0,
        },
        {
            id: 'g0-name',
            type: 'text',
            x: 10,
            y: 10,
            w: 100,
            h: 20,
            rotation: 0,
            content: { bind: 'graduate', slot: 0, field: 'name' },
            font: 'noto-serif',
            size: 10,
            color: 'ink',
            align: 'center',
            weight: 'bold',
        },
        {
            id: 'g0-photo',
            type: 'photo',
            x: 10,
            y: 40,
            w: 100,
            h: 80,
            rotation: 0,
            frame: 'rounded',
            source: { bind: 'graduate', slot: 0, field: 'photo' },
            crop: { zoom: 1, cx: 0.5, cy: 0.5 },
        },
    ],
};

describe('printDesignDocumentSchema', () => {
    it('accepts a valid document', () => {
        expect(printDesignDocumentSchema.parse(BASE)).toEqual(BASE);
    });

    it('rejects a size from another product', () => {
        expect(printDesignDocumentSchema.safeParse({ ...BASE, size: 'poster-a3' }).success).toBe(false);
    });

    it('rejects a sticker variant on a banner', () => {
        expect(printDesignDocumentSchema.safeParse({ ...BASE, variant: 'photo' }).success).toBe(false);
    });

    it('rejects duplicate item ids', () => {
        expect(printDesignDocumentSchema.safeParse({ ...BASE, items: [BASE.items[1], BASE.items[1]] }).success).toBe(false);
    });

    it('rejects more than 10 graduates', () => {
        const graduates = Array.from({ length: 11 }, (_, i) => ({ ...BASE.graduates[0], id: `g${i}` }));
        expect(printDesignDocumentSchema.safeParse({ ...BASE, graduates }).success).toBe(false);
    });

    it('exports to JSON Schema for the backend', () => {
        expect(() => z.toJSONSchema(printDesignDocumentSchema, { target: 'draft-2020-12', reused: 'ref', unrepresentable: 'throw' })).not.toThrow();
    });
});
