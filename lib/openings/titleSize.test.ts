import { describe, expect, it } from 'vitest';

import { titleSize } from '@/lib/openings/titleSize';

const BOX = { width: 340, height: 160 };

describe('titleSize', () => {
    it('keeps the full size when the title fits', () => {
        expect(titleSize(['Μαρία', '&', 'Γιώργος'], 44, BOX)).toBe(44);
    });

    it('shrinks for a long name', () => {
        const size = titleSize(['Κωνσταντίνος-Παναγιώτης', '&', 'Μαρία'], 44, BOX);
        expect(size).toBeLessThan(30);
        expect(size * 0.56 * 'Κωνσταντίνος-Παναγιώτης'.length).toBeLessThanOrEqual(BOX.width);
    });

    it('shrinks for a long title', () => {
        const title = 'Γάμος Κωνσταντίνας & Αλέξανδρου και βάπτιση του μικρού Νικόλα';
        expect(titleSize([title], 38, BOX)).toBeLessThan(38);
    });

    it('never goes below 14px', () => {
        expect(titleSize(['α'.repeat(400)], 44, BOX)).toBe(14);
    });
});
