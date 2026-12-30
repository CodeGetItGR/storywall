type Point = { x: number; y: number };

// Which way a drag moves along a row: 1 for the next one, -1 for the one before, 0 when it was a tap or a scroll.
export function swipeStep(from: Point, to: Point): -1 | 0 | 1 {
    const across = to.x - from.x;
    const down = to.y - from.y;
    if (Math.abs(across) <= 40 || Math.abs(across) <= Math.abs(down) * 1.3) return 0;
    return across < 0 ? 1 : -1;
}
