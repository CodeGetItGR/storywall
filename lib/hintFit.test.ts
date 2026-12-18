import { describe, expect, it } from 'vitest';

import { hintFitScale, hintWords } from '@/lib/hintFit';

describe('hintFitScale', () => {
    it('keeps the size when the longest word fits', () => {
        expect(hintFitScale(150, 177)).toBe(1);
        expect(hintFitScale(177, 177)).toBe(1);
        expect(hintFitScale(0, 177)).toBe(1);
        expect(hintFitScale(150, 0)).toBe(1);
    });

    it('draws it smaller so the word fits on one line', () => {
        const scale = hintFitScale(190, 177);
        expect(scale).toBeLessThan(1);
        expect(190 * scale).toBeLessThanOrEqual(177);
    });

    it('never goes below half size', () => {
        expect(hintFitScale(1000, 100)).toBe(0.5);
    });
});

describe('hintWords', () => {
    it('splits the hint as the text draws it', () => {
        expect(hintWords('Ονοματεπώνυμο', 'none')).toEqual(['Ονοματεπώνυμο']);
        expect(hintWords('Τελετή  γάμου', 'uppercase')).toEqual(['ΤΕΛΕΤΉ', 'ΓΆΜΟΥ']);
    });
});
