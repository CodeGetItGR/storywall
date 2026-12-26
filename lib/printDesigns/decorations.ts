import { ellipseCmds, rectCmds, roundedRectCmds, toSvgPath } from '@/lib/printDesigns/geometry';
import type { ColorRole, DecorationKind } from '@/lib/printDesigns/keys';
import { mixHex, type Palette } from '@/lib/printDesigns/palettes';

// Where a path's colour comes from: a palette role, the item's own colour, a mix of the item's
// colour with a fixed colour (as invitation.css's --grad-* do), or a fixed colour.
export type Paint = { role: ColorRole } | { main: true } | { mix: number; with: string } | { hex: string };

export type DecorationPath = {
    d: string;
    fill?: Paint;
    stroke?: Paint;
    strokeWidth?: number;
    opacity?: number;
    // The sticker's white die-cut edge: a white stroke of this width drawn under the path.
    outline?: number;
    // Degrees around (cx, cy), in the drawing's units.
    rotate?: readonly [number, number, number];
};

export type Decoration = { viewBox: { w: number; h: number }; paths: readonly DecorationPath[] };

const MAIN: Paint = { main: true };
const INK: Paint = { role: 'ink' };
// invitation.css: --grad-accent, --grad-rose, --grad-soft, --grad-deep.
// The feed mixes gold into this one; in print it is a lighter tint of the chosen colour (spec §6.4).
const ACCENT: Paint = { mix: 0.6, with: '#ffffff' };
const ROSE: Paint = { mix: 0.4, with: '#e98a8a' };
const SOFT: Paint = { mix: 0.4, with: '#ffffff' };
const DEEP: Paint = { mix: 0.5, with: '#1f3b2c' };
const hex = (value: string): Paint => ({ hex: value });

const rect = (x: number, y: number, w: number, h: number) => toSvgPath(rectCmds({ x, y, w, h }));
const rounded = (x: number, y: number, w: number, h: number, r: number) => toSvgPath(roundedRectCmds({ x, y, w, h }, r));
const ellipse = (cx: number, cy: number, rx: number, ry: number) => toSvgPath(ellipseCmds({ x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry }));

// The photo frame's leaves (lib/uploadFrame.ts) as an open wreath: six up each side of a circle.
const LAUREL_LEAVES: readonly DecorationPath[] = [1, -1].flatMap((side) =>
    [0, 1, 2, 3, 4, 5].map((i) => {
        const turn = side * (168 - i * 27);
        const angle = (turn * Math.PI) / 180;
        const cx = 50 + 36 * Math.sin(angle);
        const cy = 50 - 36 * Math.cos(angle);
        return { d: ellipse(cx, cy, 5.5, 11.5), fill: MAIN, rotate: [turn + side * 24, cx, cy] as const };
    }),
);

export const DECORATIONS: Record<DecorationKind, Decoration> = {
    cap: {
        viewBox: { w: 120, h: 92 },
        paths: [
            { d: 'M30 40 v24 c0 12 60 12 60 0 v-24 z', fill: INK },
            { d: 'M30 52 c0 9 60 9 60 0', stroke: hex('#ffffff'), strokeWidth: 3, opacity: 0.12 },
            { d: 'M60 6L116 30L60 54L4 30Z', fill: INK },
            { d: 'M60 6L116 30L60 30Z', fill: hex('#ffffff'), opacity: 0.1 },
            { d: 'M60 54L116 30L116 33L60 57L4 33L4 30Z', fill: hex('#000000'), opacity: 0.3 },
            { d: ellipse(60, 30, 3.4, 3.4), fill: MAIN },
            { d: 'M60 30 C80 34 92 36 100 40 L100 70', stroke: MAIN, strokeWidth: 2.6 },
            { d: 'M96 70 h8 l2 16 h-12 z', fill: MAIN },
        ],
    },
    diploma: {
        viewBox: { w: 120, h: 70 },
        paths: [
            { d: rounded(16, 16, 92, 34, 17), fill: hex('#fbf6ea'), outline: 9 },
            { d: ellipse(18, 33, 9, 17), fill: hex('#efe4cc'), outline: 9 },
            { d: ellipse(18, 33, 4, 9), fill: hex('#d8c9a6') },
            { d: 'M30 26h66M30 33h56M30 40h62', stroke: hex('#e2d6bb'), strokeWidth: 2 },
            { d: rect(58, 14, 13, 38), fill: MAIN },
            { d: 'M64 52 l-9 15 6-2 3 5 M65 52 l9 15-6-2-3 5', fill: MAIN },
        ],
    },
    books: {
        viewBox: { w: 110, h: 80 },
        paths: [
            { d: rounded(8, 52, 94, 20, 3), fill: MAIN, outline: 8 },
            { d: rounded(16, 32, 80, 20, 3), fill: ROSE, outline: 8 },
            { d: rounded(10, 12, 84, 20, 3), fill: hex('#f2e3c2'), outline: 8 },
            { d: 'M20 58h70M26 38h58M20 18h62', stroke: hex('#ffffff'), strokeWidth: 2, opacity: 0.55 },
        ],
    },
    champagne: {
        viewBox: { w: 70, h: 110 },
        paths: [
            {
                d: 'M26 44 c-8 8 -10 18 -10 30 v28 c0 4 3 6 6 6 h26 c3 0 6-2 6-6 v-28 c0-12-2-22-10-30 v-18 h-18 z',
                fill: DEEP,
                outline: 8,
            },
            { d: rect(26, 20, 18, 10), fill: ACCENT },
            { d: rounded(16, 66, 38, 24, 2), fill: hex('#f6efe0') },
            { d: 'M24 74h22M27 81h16', stroke: MAIN, strokeWidth: 2.4 },
            { d: ellipse(44, 10, 5, 5), fill: ACCENT },
            { d: ellipse(56, 16, 3.2, 3.2), fill: SOFT },
            { d: ellipse(30, 6, 3, 3), fill: ROSE },
            { d: ellipse(60, 4, 2.4, 2.4), fill: ACCENT },
        ],
    },
    star: {
        viewBox: { w: 40, h: 40 },
        paths: [{ d: 'M20 3 l5 11 12 1.4-9 8 2.6 12L20 29.5 9.4 35.4 12 23.4l-9-8L15 14z', fill: ACCENT, outline: 5 }],
    },
    laurel: { viewBox: { w: 100, h: 100 }, paths: LAUREL_LEAVES },
    confetti: {
        viewBox: { w: 60, h: 40 },
        paths: [
            { d: rounded(4, 8, 8, 4, 1), fill: SOFT, rotate: [-20, 8, 10] },
            { d: rounded(24, 2, 8, 4, 1), fill: ACCENT, rotate: [25, 28, 4] },
            { d: ellipse(46, 12, 3, 3), fill: ROSE },
            { d: rounded(14, 26, 8, 4, 1), fill: ROSE, rotate: [40, 18, 28] },
            { d: ellipse(38, 30, 2.6, 2.6), fill: MAIN },
            { d: rounded(48, 28, 7, 3.6, 1), fill: SOFT, rotate: [-35, 51, 30] },
        ],
    },
};

// Height over width.
export function decorationRatio(kind: DecorationKind): number {
    const { w, h } = DECORATIONS[kind].viewBox;
    return h / w;
}

export function resolvePaint(paint: Paint | undefined, palette: Palette, main: string): string | null {
    if (!paint) return null;
    if ('role' in paint) return palette[paint.role];
    if ('main' in paint) return main;
    if ('mix' in paint) return mixHex(main, paint.with, paint.mix);
    return paint.hex;
}
