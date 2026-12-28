import { expect, it } from 'vitest';

import { specksOf } from '@/lib/designs/runtime/dust';

it('has twenty specks of his sizes and speeds, already on their way', () => {
    const specks = specksOf('cover');
    expect(specks).toHaveLength(20);
    for (const { left, size, seconds, ahead } of specks) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left).toBeLessThanOrEqual(98);
        expect(size).toBeGreaterThanOrEqual(5);
        expect(size).toBeLessThanOrEqual(14);
        expect(seconds).toBeGreaterThanOrEqual(9);
        expect(seconds).toBeLessThanOrEqual(19);
        expect(ahead).toBeGreaterThanOrEqual(0);
        expect(ahead).toBeLessThanOrEqual(19);
    }
});

it('spreads them over the whole width', () => {
    const thirds = specksOf('cover').map(({ left }) => Math.floor(left / 33));
    expect(new Set(thirds)).toEqual(new Set([0, 1, 2]));
});

// The server draws them first, and the browser must find the same.
it('gives a section the same ones every time, and another section others', () => {
    expect(specksOf('cover')).toEqual(specksOf('cover'));
    expect(specksOf('gift')).not.toEqual(specksOf('cover'));
});
