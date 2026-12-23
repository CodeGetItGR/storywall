import type { GraduateBinding, PrintItem, TextItem } from '@/lib/printDesigns/document';
import { apply, rotateAround } from '@/lib/printDesigns/geometry';
import type { DecorationKind, FontKey, PhotoFrame } from '@/lib/printDesigns/keys';
import { bleedRect, type PrintSizeSpec, type Rect } from '@/lib/printDesigns/printSpecs';

export const bind = (slot: number | 'each', field: GraduateBinding['field']): GraduateBinding => ({ bind: 'graduate', slot, field });

// The locked page colour under everything, running into the bleed.
export function background(spec: PrintSizeSpec): PrintItem {
    const r = bleedRect(spec);
    return { id: 'bg', type: 'shape', shape: 'rect', ...r, rotation: 0, locked: true, fill: 'background', stroke: null, strokeWidth: 0 };
}

export function text(
    id: string,
    box: Rect,
    content: TextItem['content'],
    o: { font: FontKey; size: number; weight?: 'regular' | 'bold'; color?: TextItem['color']; align?: TextItem['align']; rotation?: number },
): TextItem {
    return {
        id,
        type: 'text',
        ...box,
        rotation: o.rotation ?? 0,
        content,
        font: o.font,
        size: o.size,
        weight: o.weight ?? 'regular',
        color: o.color ?? 'ink',
        align: o.align ?? 'center',
    };
}

export function decoration(id: string, box: Rect, kind: DecorationKind, rotation = 0): PrintItem {
    return { id, type: 'decoration', ...box, rotation, kind, color: 'accent' };
}

// Faces sit above a portrait photo's middle, so a crop keeps a little more of the top.
export const PORTRAIT_CROP = { zoom: 1, cx: 0.5, cy: 0.4 } as const;

// The event title across the header. It starts large and shrinks to fit.
export function headline(header: Rect, font: FontKey): PrintItem[] {
    if (header.h <= 0) return [];
    const box = { x: header.x + header.w * 0.04, y: header.y + header.h * 0.15, w: header.w * 0.92, h: header.h * 0.7 };
    return [text('title', box, { bind: 'title' }, { font, size: box.h * 0.5, weight: 'bold' })];
}

export type GroupOptions = {
    frame: PhotoFrame;
    // Photo item width / height.
    aspect: number;
    nameFont: FontKey;
    bodyFont: FontKey;
    // Share of the cell's inner width the photo may take.
    photoWidth?: number;
    // Share of the cell's inner height kept free above the photo (for a cap).
    topRoom?: number;
    // Share of the inner height under the photo for name, degree and university.
    textShare?: number;
};

const PAD = 0.04;

// A graduate's photo with name, degree and university under it. Ids: g<slot>-photo, -name, -degree, -university.
export function graduateGroup(cell: Rect, slot: number | 'each', o: GroupOptions): { items: PrintItem[]; photo: Rect } {
    const pad = Math.min(cell.w, cell.h) * PAD;
    const inner = { x: cell.x + pad, y: cell.y + pad, w: cell.w - 2 * pad, h: cell.h - 2 * pad };
    const top = inner.h * (o.topRoom ?? 0);
    // Bounded by the width too, so a full name fits on one line at close to its full size.
    const textH = Math.min(inner.h * (o.textShare ?? 0.3), inner.w * 0.36);
    const area = { w: inner.w * (o.photoWidth ?? 1), h: inner.h - top - textH };
    const w = Math.min(area.w, area.h * o.aspect);
    const h = w / o.aspect;
    const photo = { x: inner.x + (inner.w - w) / 2, y: inner.y + top + (area.h - h) / 2, w, h };
    const id = `g${slot === 'each' ? 'e' : slot}`;
    const line = (i: number, share: number): Rect => ({ x: inner.x, y: photo.y + h + textH * (0.06 + i), w: inner.w, h: textH * share });
    const items: PrintItem[] = [
        { id: `${id}-photo`, type: 'photo', ...photo, rotation: 0, frame: o.frame, source: bind(slot, 'photo'), crop: { ...PORTRAIT_CROP } },
        text(`${id}-name`, line(0, 0.38), bind(slot, 'name'), { font: o.nameFont, size: textH * 0.38 * 0.5, weight: 'bold' }),
        text(`${id}-degree`, line(0.4, 0.27), bind(slot, 'degree'), { font: o.bodyFont, size: textH * 0.27 * 0.5 }),
        text(`${id}-university`, line(0.68, 0.27), bind(slot, 'university'), { font: o.bodyFont, size: textH * 0.27 * 0.5 }),
    ];
    return { items, photo };
}

// Turns a box about a pivot: its centre moves and its own rotation grows, so it stays stuck to what
// it sits on (a polaroid's name turns with the polaroid).
export function turnAbout<T extends Rect & { rotation: number }>(box: T, pivot: { x: number; y: number }, deg: number): T {
    const c = apply(rotateAround(deg, pivot.x, pivot.y), { x: box.x + box.w / 2, y: box.y + box.h / 2 });
    return { ...box, x: c.x - box.w / 2, y: c.y - box.h / 2, rotation: box.rotation + deg };
}
