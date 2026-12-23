import { type PrintSizeSpec, type Rect, safeRect } from '@/lib/printDesigns/printSpecs';

export type Guide = { axis: 'x' | 'y'; at: number };
export type SnapTargets = { x: number[]; y: number[] };

export const ROTATION_SNAP_DEG = 3;

// Page centre lines, the safe line, and other items' edges and centres (spec §5.3).
export function snapTargets(spec: PrintSizeSpec, others: readonly Rect[]): SnapTargets {
    const safe = safeRect(spec);
    return {
        x: [spec.width / 2, safe.x, safe.x + safe.w, ...others.flatMap((r) => [r.x, r.x + r.w / 2, r.x + r.w])],
        y: [spec.height / 2, safe.y, safe.y + safe.h, ...others.flatMap((r) => [r.y, r.y + r.h / 2, r.y + r.h])],
    };
}

function nearest(edges: number[], targets: number[], threshold: number): { delta: number; at: number } | null {
    let best: { delta: number; at: number } | null = null;
    for (const edge of edges) {
        for (const at of targets) {
            const delta = at - edge;
            if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, at };
        }
    }
    return best;
}

// `threshold` is in design mm; the editor turns its on-screen distance into mm at the current zoom.
export function snapBox(box: Rect, targets: SnapTargets, threshold: number): { dx: number; dy: number; guides: Guide[] } {
    const x = nearest([box.x, box.x + box.w / 2, box.x + box.w], targets.x, threshold);
    const y = nearest([box.y, box.y + box.h / 2, box.y + box.h], targets.y, threshold);
    const guides: Guide[] = [];
    if (x) guides.push({ axis: 'x', at: x.at });
    if (y) guides.push({ axis: 'y', at: y.at });
    return { dx: x?.delta ?? 0, dy: y?.delta ?? 0, guides };
}

// To the nearest quarter turn within 3°, otherwise unchanged; always in (-180, 180].
export function snapRotation(deg: number): number {
    const normal = ((((deg + 180) % 360) + 360) % 360) - 180;
    const quarter = Math.round(normal / 90) * 90;
    const snapped = Math.abs(normal - quarter) <= ROTATION_SNAP_DEG ? quarter : normal;
    return snapped === -180 ? 180 : snapped === 0 ? 0 : snapped;
}
