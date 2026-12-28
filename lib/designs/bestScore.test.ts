import { afterEach, describe, expect, it, vi } from 'vitest';

import { readBest, saveBest } from '@/lib/designs/bestScore';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('the best score', () => {
    it('stays on the phone, for each event its own', () => {
        expect(readBest('a')).toBe(0);
        saveBest('a', 12);
        saveBest('b', 3);
        expect([readBest('a'), readBest('b'), readBest('c')]).toEqual([12, 3, 0]);
    });

    it.each(['', 'twelve', '-3', '2.5', 'Infinity', '{"n":3}'])('is 0 when what is saved is no score: %j', (saved) => {
        saveBest('a', 12);
        window.localStorage.setItem(window.localStorage.key(0)!, saved);
        expect(readBest('a')).toBe(0);
    });

    it('is 0 without storage, and saving it does nothing', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('full');
        });
        expect(() => saveBest('a', 12)).not.toThrow();
        expect(readBest('a')).toBe(0);
    });
});
