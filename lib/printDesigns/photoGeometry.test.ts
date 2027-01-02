import { describe, expect, it } from 'vitest';

import { apply } from '@/lib/printDesigns/geometry';
import { cropPlacement, frameWindow, orientationMatrix, uprightSize } from '@/lib/printDesigns/photoGeometry';

describe('photoGeometry', () => {
    it('swaps width and height for orientations 5 to 8', () => {
        expect(uprightSize({ width: 4000, height: 3000, orientation: 6 })).toEqual({ w: 3000, h: 4000 });
        expect(uprightSize({ width: 4000, height: 3000, orientation: 3 })).toEqual({ w: 4000, h: 3000 });
    });

    it('maps the stored top-left corner where the orientation says', () => {
        // 6: the stored image needs a quarter turn clockwise; its top-left ends top-right.
        expect(apply(orientationMatrix(6, 30, 40), { x: 0, y: 0 })).toEqual({ x: 30, y: 0 });
        expect(apply(orientationMatrix(8, 30, 40), { x: 0, y: 0 })).toEqual({ x: 0, y: 40 });
        expect(apply(orientationMatrix(1, 30, 40), { x: 1, y: 1 })).toEqual({ x: 30, y: 40 });
    });

    it('covers the frame at zoom 1 and centres the chosen point', () => {
        const placed = cropPlacement({ x: 0, y: 0, w: 100, h: 100 }, { w: 200, h: 100 }, { zoom: 1, cx: 0.5, cy: 0.5 });
        expect(placed).toEqual({ x: -50, y: 0, w: 200, h: 100 });
    });

    it('never shows an edge inside the frame', () => {
        const placed = cropPlacement({ x: 0, y: 0, w: 100, h: 100 }, { w: 200, h: 100 }, { zoom: 1, cx: 0, cy: 0.5 });
        expect(placed.x).toBe(0);
    });

    it('leaves a polaroid margin around the photo window', () => {
        const window = frameWindow('polaroid', { w: 100, h: 118 });
        expect(window.x).toBeCloseTo(6);
        expect(window.w).toBeCloseTo(88);
        expect(window.h).toBeCloseTo(88);
    });
});
