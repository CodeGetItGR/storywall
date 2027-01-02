import { describe, expect, it } from 'vitest';

import {
    apply,
    boundsOf,
    boxCorners,
    ellipseCmds,
    itemMatrix,
    multiply,
    rectCmds,
    rectsOverlap,
    rotate,
    roundedRectCmds,
    toSvgPath,
    translate,
} from '@/lib/printDesigns/geometry';

describe('geometry', () => {
    it('composes matrices right to left', () => {
        const m = multiply(translate(10, 0), rotate(90));
        const p = apply(m, { x: 1, y: 0 });
        expect(p.x).toBeCloseTo(10);
        expect(p.y).toBeCloseTo(1);
    });

    it('rotates an item around its centre', () => {
        const corners = boxCorners({ x: 0, y: 0, w: 20, h: 10, rotation: 90 });
        const b = boundsOf(corners);
        expect(b.x).toBeCloseTo(5);
        expect(b.y).toBeCloseTo(-5);
        expect(b.w).toBeCloseTo(10);
        expect(b.h).toBeCloseTo(20);
    });

    it('maps local (0,0) to the box corner when unrotated', () => {
        const p = apply(itemMatrix({ x: 7, y: 3, w: 4, h: 2, rotation: 0 }), { x: 0, y: 0 });
        expect(p).toEqual({ x: 7, y: 3 });
    });

    it('writes paths as absolute commands', () => {
        expect(toSvgPath(rectCmds({ x: 0, y: 0, w: 2, h: 1 }))).toBe('M0 0L2 0L2 1L0 1Z');
        expect(roundedRectCmds({ x: 0, y: 0, w: 10, h: 10 }, 2)[0]).toEqual({ op: 'M', x: 2, y: 0 });
        expect(ellipseCmds({ x: 0, y: 0, w: 10, h: 10 }).filter((c) => c.op === 'C')).toHaveLength(4);
    });

    it('detects overlap but not touching', () => {
        expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
        expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
    });
});
