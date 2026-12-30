import { describe, expect, it } from 'vitest';

import { swipeStep } from '@/lib/site/socialFeed/swipe';

const from = { x: 200, y: 200 };

describe('swipeStep', () => {
    it('goes forward to the left and back to the right', () => {
        expect(swipeStep(from, { x: 150, y: 205 })).toBe(1);
        expect(swipeStep(from, { x: 250, y: 205 })).toBe(-1);
    });

    it('ignores a tap, a short move and a scroll', () => {
        expect(swipeStep(from, from)).toBe(0);
        expect(swipeStep(from, { x: 160, y: 200 })).toBe(0);
        expect(swipeStep(from, { x: 140, y: 260 })).toBe(0);
    });
});
