import { describe, expect, it } from 'vitest';

import { printSize } from '@/lib/printDesigns/printSpecs';
import { snapBox, snapRotation, snapTargets } from '@/lib/printDesigns/snapping';

describe('snapping', () => {
    const targets = snapTargets(printSize('poster-a3'), [{ x: 100, y: 100, w: 50, h: 20 }]);

    it('snaps a centre to the page centre line', () => {
        const out = snapBox({ x: 148.5 - 10 + 1.2, y: 300, w: 20, h: 10 }, snapTargets(printSize('poster-a3'), []), 2);
        expect(out.dx).toBeCloseTo(-1.2);
        expect(out.guides).toContainEqual({ axis: 'x', at: 148.5 });
    });

    it("snaps an edge to another item's edge", () => {
        const out = snapBox({ x: 151, y: 400, w: 20, h: 10 }, targets, 2);
        expect(out.dx).toBeCloseTo(-1);
    });

    it('leaves a box alone outside the threshold', () => {
        expect(snapBox({ x: 60, y: 60, w: 7, h: 7 }, targets, 2)).toEqual({ dx: 0, dy: 0, guides: [] });
    });

    it('snaps rotation to quarter turns within 3°', () => {
        expect(snapRotation(88)).toBe(90);
        expect(snapRotation(-2)).toBe(0);
        expect(snapRotation(45)).toBe(45);
        expect(snapRotation(358)).toBe(0);
    });
});
