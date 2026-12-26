import { describe, expect, it } from 'vitest';

import { boundsOf, boxCorners, rectsOverlap } from '@/lib/printDesigns/geometry';
import { printSize, safeRect } from '@/lib/printDesigns/printSpecs';
import { cellRects, fitGroup, headerAndGrid, rowsForShape } from '@/lib/printDesigns/templates/layout';

describe('template layout', () => {
    it('splits graduates into rows by shape', () => {
        expect(rowsForShape('wide2', 5)).toEqual([5]);
        expect(rowsForShape('wide2', 7)).toEqual([4, 3]);
        expect(rowsForShape('poster', 5)).toEqual([2, 3]);
        expect(rowsForShape('poster', 4)).toEqual([2, 2]);
        expect(rowsForShape('wide3', 5)).toEqual([5]);
        expect(rowsForShape('wide3', 7)).toEqual([4, 3]);
        expect(rowsForShape('rollup', 3)).toEqual([1, 1, 1]);
        expect(rowsForShape('rollup', 7)).toEqual([2, 2, 2, 1]);
        expect(rowsForShape('poster', 0)).toEqual([]);
    });

    it('keeps the header and grid inside the safe area', () => {
        for (const key of ['banner-200x100', 'banner-150x50', 'rollup-85x200', 'poster-a3'] as const) {
            const spec = printSize(key);
            const safe = safeRect(spec);
            const { header, grid } = headerAndGrid(spec);
            expect(header.y).toBeGreaterThanOrEqual(safe.y);
            expect(grid.y + grid.h).toBeLessThanOrEqual(safe.y + safe.h + 1e-6);
            expect(rectsOverlap(header, grid)).toBe(false);
        }
    });

    it('lays cells inside the grid without overlap, rows centred', () => {
        const grid = { x: 0, y: 0, w: 300, h: 200 };
        const cells = cellRects(grid, [2, 3]);
        expect(cells).toHaveLength(5);
        for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) expect(rectsOverlap(cells[i], cells[j])).toBe(false);
        // The row of two is centred under the row of three.
        expect(cells[0].x - grid.x).toBeCloseTo(grid.x + grid.w - (cells[1].x + cells[1].w));
    });

    it('shrinks a group about its centre until it fits the cell', () => {
        const cell = { x: 0, y: 0, w: 100, h: 100 };
        const items = [
            { x: -10, y: 0, w: 120, h: 50, rotation: 0 },
            { x: 20, y: 60, w: 60, h: 20, rotation: 30 },
        ];
        const fitted = fitGroup(items, cell);
        const b = boundsOf(fitted.flatMap(boxCorners));
        expect(b.x).toBeGreaterThanOrEqual(-1e-6);
        expect(b.x + b.w).toBeLessThanOrEqual(100 + 1e-6);
    });
});
