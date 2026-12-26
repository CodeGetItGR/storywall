import { graduateRows } from '@/lib/feedGraduates';
import { boundsOf, type Box, boxCorners } from '@/lib/printDesigns/geometry';
import { type PrintShape, type PrintSizeSpec, type Rect, safeRect } from '@/lib/printDesigns/printSpecs';

// How many graduates sit in each row (spec §6.2). Banners keep up to 5 in one row: two rows would
// halve the photos and leave the sides empty.
export function rowsForShape(shape: PrintShape, count: number): number[] {
    const n = Math.max(0, Math.floor(count));
    if (n === 0) return [];
    if (shape === 'wide2' || shape === 'wide3') return n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
    if (shape === 'rollup') {
        if (n <= 4) return Array.from({ length: n }, () => 1);
        return [...Array.from({ length: Math.floor(n / 2) }, () => 2), ...(n % 2 ? [1] : [])];
    }
    if (shape === 'round' || shape === 'square') return [1];
    return graduateRows(n);
}

// The share of the safe area's height the headline takes, by shape.
const HEADER_SHARE: Record<PrintShape, number> = { wide2: 0.22, wide3: 0.3, rollup: 0.16, poster: 0.2, round: 0, square: 0 };
const HEADER_GAP = 0.03;

export function headerAndGrid(spec: PrintSizeSpec): { header: Rect; grid: Rect } {
    const safe = safeRect(spec);
    const headerH = safe.h * HEADER_SHARE[spec.shape];
    const gap = headerH > 0 ? safe.h * HEADER_GAP : 0;
    return {
        header: { x: safe.x, y: safe.y, w: safe.w, h: headerH },
        grid: { x: safe.x, y: safe.y + headerH + gap, w: safe.w, h: safe.h - headerH - gap },
    };
}

// A cell is never wider than this share of its height, so photos stay large on wide banners.
const MAX_CELL_RATIO = 1.1;

export function cellRects(grid: Rect, rows: readonly number[]): Rect[] {
    if (rows.length === 0) return [];
    const cols = Math.max(...rows);
    const rowH = grid.h / rows.length;
    const cellW = Math.min(grid.w / cols, rowH * MAX_CELL_RATIO);
    return rows.flatMap((length, r) => {
        const left = grid.x + (grid.w - length * cellW) / 2;
        return Array.from({ length }, (_, c) => ({ x: left + c * cellW, y: grid.y + r * rowH, w: cellW, h: rowH }));
    });
}

// Scales a group of boxes uniformly about the cell's centre until their rotated corners fit inside it.
export function fitGroup<T extends Box>(items: readonly T[], cell: Rect): T[] {
    if (items.length === 0) return [];
    const b = boundsOf(items.flatMap(boxCorners));
    const k = Math.min(1, cell.w / b.w, cell.h / b.h);
    const cx = cell.x + cell.w / 2;
    const cy = cell.y + cell.h / 2;
    const bx = b.x + b.w / 2;
    const by = b.y + b.h / 2;
    return items.map((item) => {
        const icx = item.x + item.w / 2;
        const icy = item.y + item.h / 2;
        const ncx = cx + (icx - bx) * k;
        const ncy = cy + (icy - by) * k;
        const w = item.w * k;
        const h = item.h * k;
        return { ...item, x: ncx - w / 2, y: ncy - h / 2, w, h, ...('size' in item ? { size: (item as { size: number }).size * k } : {}) };
    });
}
