import { describe, expect, it } from 'vitest';

import { titleFontSize, titleLines } from '@/lib/feedCoverTitle';

describe('titleLines', () => {
    it('sets a couple on three lines, the "&" between the names', () => {
        expect(titleLines('Μαρία & Γιώργος')).toEqual([
            { text: 'Μαρία', joiner: false },
            { text: '&', joiner: true },
            { text: 'Γιώργος', joiner: false },
        ]);
    });

    it.each(['Ο γάμος μας', 'Μαρία&Γιώργος', 'Α & Β & Γ', ' & Γιώργος', ''])('keeps "%s" as it is', (title) => {
        expect(titleLines(title)).toEqual([{ text: title, joiner: false }]);
    });
});

describe('titleFontSize', () => {
    it("is the theme's size, unless the longest word wouldn't fit the page", () => {
        expect(titleFontSize('Μαρία & Γιώργος', 60)).toBe('min(60px, 21.0cqw)');
        expect(titleFontSize('Παπαδημητροπούλου', 60)).toBe('min(60px, 8.6cqw)');
    });

    it('takes an empty title', () => {
        expect(titleFontSize('', 40)).toMatch(/^min\(40px, /);
    });
});
