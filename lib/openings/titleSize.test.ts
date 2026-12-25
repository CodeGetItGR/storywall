import { describe, expect, it } from 'vitest';

import { TITLE_LINE, titleSize } from '@/lib/openings/titleSize';

const BOX = { width: 340, height: 160 };

// The widest letters of the invitation's fonts, measured in a browser, for one pixel of size.
const widest = (word: string) => Array.from(word).reduce((sum, letter) => sum + (/\p{Lu}/u.test(letter) ? 0.73 : 0.6), 0);

// How many rows a browser breaks the title into.
function rowsAt(title: string, size: number, width: number): number {
    return title.split(' ').reduce(
        ({ rows, used }, word) => {
            const next = used + (used && 0.3 * size) + widest(word) * size;
            return next > width && used ? { rows: rows + 1, used: widest(word) * size } : { rows, used: next };
        },
        { rows: 1, used: 0 },
    ).rows;
}

describe('titleSize', () => {
    it('keeps the full size when the title fits', () => {
        expect(titleSize(['Μαρία', '&', 'Γιώργος'], 44, BOX)).toBe(44);
    });

    it('shrinks for a long name', () => {
        const size = titleSize(['Χαραλαμποκωνσταντίνος', '&', 'Μαρία'], 44, BOX);
        expect(size).toBeLessThan(30);
        expect(size * widest('Χαραλαμποκωνσταντίνος')).toBeLessThanOrEqual(BOX.width);
    });

    it.each(['-', '–'])('lets a double name take two rows, broken after its "%s"', (dash) => {
        const box = { width: 343, height: 136 };
        const size = titleSize([`Κωνσταντίνος${dash}Παναγιώτης`], 54, box);
        // In one row it had to be 23px.
        expect(size).toBeGreaterThanOrEqual(38);
        expect(size * widest(`Κωνσταντίνος${dash}`)).toBeLessThanOrEqual(box.width);
        expect(2 * size * TITLE_LINE).toBeLessThanOrEqual(box.height);
    });

    // A browser doesn't break a line between a dash and a number.
    it('keeps two years joined by a dash in one row', () => {
        const box = { width: 200, height: 136 };
        expect(titleSize(['2025-2026'], 54, box) * widest('2025-2026')).toBeLessThanOrEqual(box.width);
    });

    it('leaves room for capitals, which are wider', () => {
        const box = { width: 343, height: 160 };
        expect(titleSize(['ΚΩΝΣΤΑΝΤΙΝΟΣ'], 44, box) * 12 * 0.73).toBeLessThanOrEqual(box.width);
        expect(titleSize(['Κωνσταντίνος'], 44, box)).toBe(44);
    });

    it('shrinks a long title until its words, wrapped, fit the height', () => {
        const title = 'Γάμος Κωνσταντίνας & Αλέξανδρου και βάπτιση του μικρού Νικόλα';
        const box = { width: 281, height: 136 };
        const size = titleSize([title], 38, box);
        expect(size).toBeGreaterThan(14);
        expect(rowsAt(title, size, box.width) * size * TITLE_LINE).toBeLessThanOrEqual(box.height);
    });

    it('never goes below 14px', () => {
        expect(titleSize(['α'.repeat(400)], 44, BOX)).toBe(14);
    });
});
