import type { Matrix } from '@/lib/printDesigns/geometry';
import type { PhotoFrame } from '@/lib/printDesigns/keys';
import type { Rect } from '@/lib/printDesigns/printSpecs';

// A photo as stored: pixel size of the stored file and its EXIF orientation (1–8).
export type PhotoInfo = { width: number; height: number; orientation: number };

export function uprightSize(info: PhotoInfo): { w: number; h: number } {
    return info.orientation >= 5 ? { w: info.height, h: info.width } : { w: info.width, h: info.height };
}

// Maps the stored image's unit square (y down) onto an upright w × h box.
export function orientationMatrix(orientation: number, w: number, h: number): Matrix {
    switch (orientation) {
        case 2:
            return [-w, 0, 0, h, w, 0];
        case 3:
            return [-w, 0, 0, -h, w, h];
        case 4:
            return [w, 0, 0, -h, 0, h];
        case 5:
            return [0, h, w, 0, 0, 0];
        case 6:
            return [0, h, -w, 0, w, 0];
        case 7:
            return [0, -h, -w, 0, w, h];
        case 8:
            return [0, -h, w, 0, 0, h];
        default:
            return [w, 0, 0, h, 0, 0];
    }
}

const POLAROID_SIDE = 0.06;

// Where the photo shows inside the item, in the item's local mm.
export function frameWindow(frame: PhotoFrame, size: { w: number; h: number }): Rect {
    if (frame !== 'polaroid') return { x: 0, y: 0, w: size.w, h: size.h };
    const m = size.w * POLAROID_SIDE;
    const side = size.w - 2 * m;
    return { x: m, y: m, w: side, h: Math.min(side, size.h - 2 * m) };
}

export function frameRadius(frame: PhotoFrame, size: { w: number; h: number }): number {
    return frame === 'rounded' ? Math.min(size.w, size.h) * 0.06 : 0;
}

// The upright image's box: it always covers the window; (cx, cy) of the photo sits at the window's
// centre unless that would show an edge.
export function cropPlacement(window: Rect, upright: { w: number; h: number }, crop: { zoom: number; cx: number; cy: number }): Rect {
    const s = Math.max(window.w / upright.w, window.h / upright.h) * crop.zoom;
    const w = upright.w * s;
    const h = upright.h * s;
    const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
    const x = clamp(window.x + window.w / 2 - crop.cx * w, window.x + window.w - w, window.x);
    const y = clamp(window.y + window.h / 2 - crop.cy * h, window.y + window.h - h, window.y);
    return { x, y, w, h };
}
