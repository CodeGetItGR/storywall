import type { Rect } from '@/lib/printDesigns/printSpecs';

// Millimetres, y pointing down (like SVG). A matrix [a, b, c, d, e, f] maps (x, y) to
// (a·x + c·y + e, b·x + d·y + f), as SVG's matrix() and PDF's cm do.
export type Matrix = readonly [number, number, number, number, number, number];
export type Point = { x: number; y: number };
export type Box = Rect & { rotation: number };

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

// m ∘ n: n applies first.
export function multiply(m: Matrix, n: Matrix): Matrix {
    return [
        m[0] * n[0] + m[2] * n[1],
        m[1] * n[0] + m[3] * n[1],
        m[0] * n[2] + m[2] * n[3],
        m[1] * n[2] + m[3] * n[3],
        m[0] * n[4] + m[2] * n[5] + m[4],
        m[1] * n[4] + m[3] * n[5] + m[5],
    ];
}

export function chain(...matrices: Matrix[]): Matrix {
    return matrices.reduce((acc, m) => multiply(acc, m), IDENTITY);
}

export const translate = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y];
export const scale = (sx: number, sy: number = sx): Matrix => [sx, 0, 0, sy, 0, 0];

// Degrees, clockwise on screen (y down), as SVG's rotate().
export function rotate(deg: number): Matrix {
    const r = (deg * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [c, s, -s, c, 0, 0];
}

export function rotateAround(deg: number, cx: number, cy: number): Matrix {
    return chain(translate(cx, cy), rotate(deg), translate(-cx, -cy));
}

export function apply(m: Matrix, p: Point): Point {
    return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
}

// Local item space (origin at the unrotated box's top-left) to design space.
export function itemMatrix(box: Box): Matrix {
    return chain(translate(box.x + box.w / 2, box.y + box.h / 2), rotate(box.rotation), translate(-box.w / 2, -box.h / 2));
}

export function boxCorners(box: Box): Point[] {
    const m = itemMatrix(box);
    return [
        { x: 0, y: 0 },
        { x: box.w, y: 0 },
        { x: box.w, y: box.h },
        { x: 0, y: box.h },
    ].map((p) => apply(m, p));
}

export function boundsOf(points: readonly Point[]): Rect {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function rectContains(outer: Rect, p: Point, tolerance = 0.01): boolean {
    return p.x >= outer.x - tolerance && p.x <= outer.x + outer.w + tolerance && p.y >= outer.y - tolerance && p.y <= outer.y + outer.h + tolerance;
}

export function insetRect(r: Rect, by: number): Rect {
    return { x: r.x + by, y: r.y + by, w: Math.max(0, r.w - 2 * by), h: Math.max(0, r.h - 2 * by) };
}

// Absolute path commands: one model for SVG strings and PDF operators.
export type PathCmd =
    { op: 'M' | 'L'; x: number; y: number } | { op: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number } | { op: 'Z' };

const KAPPA = 0.5522847498;

export function rectCmds(r: Rect): PathCmd[] {
    return [
        { op: 'M', x: r.x, y: r.y },
        { op: 'L', x: r.x + r.w, y: r.y },
        { op: 'L', x: r.x + r.w, y: r.y + r.h },
        { op: 'L', x: r.x, y: r.y + r.h },
        { op: 'Z' },
    ];
}

export function roundedRectCmds(r: Rect, radius: number): PathCmd[] {
    const k = Math.min(radius, r.w / 2, r.h / 2);
    if (k <= 0) return rectCmds(r);
    const c = k * (1 - KAPPA);
    const { x, y, w, h } = r;
    return [
        { op: 'M', x: x + k, y },
        { op: 'L', x: x + w - k, y },
        { op: 'C', x1: x + w - c, y1: y, x2: x + w, y2: y + c, x: x + w, y: y + k },
        { op: 'L', x: x + w, y: y + h - k },
        { op: 'C', x1: x + w, y1: y + h - c, x2: x + w - c, y2: y + h, x: x + w - k, y: y + h },
        { op: 'L', x: x + k, y: y + h },
        { op: 'C', x1: x + c, y1: y + h, x2: x, y2: y + h - c, x, y: y + h - k },
        { op: 'L', x, y: y + k },
        { op: 'C', x1: x, y1: y + c, x2: x + c, y2: y, x: x + k, y },
        { op: 'Z' },
    ];
}

export function ellipseCmds(r: Rect): PathCmd[] {
    const rx = r.w / 2;
    const ry = r.h / 2;
    const cx = r.x + rx;
    const cy = r.y + ry;
    const ox = rx * KAPPA;
    const oy = ry * KAPPA;
    return [
        { op: 'M', x: cx - rx, y: cy },
        { op: 'C', x1: cx - rx, y1: cy - oy, x2: cx - ox, y2: cy - ry, x: cx, y: cy - ry },
        { op: 'C', x1: cx + ox, y1: cy - ry, x2: cx + rx, y2: cy - oy, x: cx + rx, y: cy },
        { op: 'C', x1: cx + rx, y1: cy + oy, x2: cx + ox, y2: cy + ry, x: cx, y: cy + ry },
        { op: 'C', x1: cx - ox, y1: cy + ry, x2: cx - rx, y2: cy + oy, x: cx - rx, y: cy },
        { op: 'Z' },
    ];
}

const num = (v: number) => String(Math.round(v * 1000) / 1000);

export function toSvgPath(cmds: readonly PathCmd[]): string {
    return cmds
        .map((c) => {
            if (c.op === 'Z') return 'Z';
            if (c.op === 'C') return `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`;
            return `${c.op}${num(c.x)} ${num(c.y)}`;
        })
        .join('');
}
