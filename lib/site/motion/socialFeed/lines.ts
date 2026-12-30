import { type Frame, keyframes } from '@/lib/site/motion/keyframes';

// The dashes of a line run along it: copies of the line, each a quarter of a dash further, fade into one another.
export const DASH_COPIES = [0, 1, 2, 3];
const STEP = 100 / DASH_COPIES.length;
export function dashTurn(copy: number, duration: number) {
    const frames: Frame[] =
        copy === 0
            ? [
                  [0, null, 1],
                  [STEP, null, 0],
                  [100 - STEP, null, 0],
                  [100, null, 1],
              ]
            : [
                  ...(copy === 1 ? [] : ([[0, null, 0]] as const)),
                  [STEP * (copy - 1), null, 0],
                  [STEP * copy, null, 1],
                  [STEP * (copy + 1), null, 0],
                  ...(copy === 3 ? [] : ([[100, null, 0]] as const)),
              ];
    return keyframes(frames, { duration, ease: 'linear', rest: { opacity: copy === 0 ? 1 : 0 } });
}
