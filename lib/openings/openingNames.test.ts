import { describe, expect, it } from 'vitest';

import { sealMark, titleLines } from '@/lib/openings/openingNames';

const initials = (first: string, second: string) => ({ kind: 'initials', first, second });

describe('sealMark', () => {
    it.each([
        ['Μαρία & Γιώργος', 'Μ', 'Γ'],
        ['Άννα + Ίων', 'Α', 'Ι'],
        ['έλενα και όθων', 'Ε', 'Ο'],
        ['Mary and John', 'M', 'J'],
        ['Μαρία&Γιώργος', 'Μ', 'Γ'],
        ['Άννα-Μαρία & Νίκος', 'Α', 'Ν'],
        ['Μαρία Παππά & Γιώργος Νικολάου', 'Μ', 'Γ'],
        ['ΜΑΡΙΑ & ΓΙΩΡΓΟΣ', 'Μ', 'Γ'],
        ['Γαμβρός & Νύφη', 'Γ', 'Ν'],
    ])('writes the initials of %s', (title, first, second) => {
        expect(sealMark(title, 'WEDDING')).toEqual(initials(first, second));
    });

    it.each([
        ['one name', 'Μαρία'],
        ['three names', 'Μαρία & Γιώργος & Νίκος'],
        ['a list', 'Μαρία, Γιώργος & Νίκος'],
        ['a word before the names', 'Γάμος Μαρίας & Γιώργου'],
        ['two kinds of event', 'Γάμος & Βάπτιση'],
        ['event words in capitals', 'ΓΑΜΟΣ & ΒΑΠΤΙΣΗ'],
        ['event words in the plural', 'Γάμοι & Βαφτίσια'],
        ['event words in the genitive', 'Βάπτισης και Γενεθλίων'],
        ['dots for names', '. & .'],
        ['a sentence', 'Our wedding and party'],
        ['nothing', '  '],
    ])('draws a heart for %s', (_what, title) => {
        expect(sealMark(title, 'WEDDING')).toEqual({ kind: 'heart' });
    });

    it('draws a heart for families and a star for the rest', () => {
        for (const type of ['WEDDING', 'BAPTISM', 'BABY_SHOWER', 'GENDER_REVEAL']) expect(sealMark('Η γιορτή μας', type).kind).toBe('heart');
        for (const type of ['BIRTHDAY', 'GRADUATION', 'SOCIAL_EVENT', undefined]) expect(sealMark('Η γιορτή μας', type).kind).toBe('star');
    });
});

describe('titleLines', () => {
    it("stacks a couple's names with the host's own joiner", () => {
        expect(titleLines('Μαρία & Γιώργος', true)).toEqual(['Μαρία', '&', 'Γιώργος']);
        expect(titleLines('Μαρία και Γιώργος', true)).toEqual(['Μαρία', 'και', 'Γιώργος']);
    });

    it('keeps any other title, or one line when asked', () => {
        expect(titleLines('Η βάπτιση της Νεφέλης', true)).toEqual(['Η βάπτιση της Νεφέλης']);
        expect(titleLines('Μαρία & Γιώργος', false)).toEqual(['Μαρία & Γιώργος']);
    });
});
