import { describe, expect, it } from 'vitest';

import { hundredthsToTyped, parseTypedHundredths, parseTypedWhole } from '@/lib/typedAmount';

describe('parseTypedHundredths', () => {
    it.each([
        ['49', 4_900],
        ['49.9', 4_990],
        ['49,9', 4_990],
        ['49.90', 4_990],
        ['49,90', 4_990],
        ['0,50', 50],
        ['0', 0],
        [' 49,90 € ', 4_990],
        ['€49.90', 4_990],
        // Greek and English thousands
        ['1.234,50', 123_450],
        ['1,234.50', 123_450],
        ['1.234', 123_400],
        ['1,234', 123_400],
        ['1.234.567,89', 123_456_789],
        ['1,234,567.89', 123_456_789],
        ['1.234.567', 123_456_700],
        ['1 234,50', 123_450],
        ['1\u00a0234,50', 123_450],
        ['1234,5', 123_450],
    ])('reads %s as %i cents', (text, cents) => {
        expect(parseTypedHundredths(text)).toBe(cents);
    });

    it.each([
        '',
        '  ',
        'abc',
        '-5',
        '+5',
        '1e3',
        '49.',
        '49,',
        ',5',
        '.5',
        '49.9000',
        '1.23.4',
        '1,23,456',
        '1.2345',
        '1234.567',
        '0.500',
        '1.234.50',
        '1,234,50',
        '1.234,5.0',
        '12 34',
        '4 9,90',
        '1,234.567',
        '99999999999999999',
    ])('refuses %j instead of guessing', (text) => {
        expect(parseTypedHundredths(text)).toBeNull();
    });
});

describe('hundredthsToTyped', () => {
    it('writes what the parser reads back, with the decimal mark of the language', () => {
        expect(hundredthsToTyped(4_900, 'el')).toBe('49');
        expect(hundredthsToTyped(4_990, 'el')).toBe('49,90');
        expect(hundredthsToTyped(4_990, 'en')).toBe('49.90');
        expect(hundredthsToTyped(123_450, 'el')).toBe('1234,50');
        for (const cents of [0, 5, 50, 99, 100, 4_990, 99_999, 100_000, 123_400, 123_450, 123_456_789]) {
            for (const locale of ['el', 'en']) expect(parseTypedHundredths(hundredthsToTyped(cents, locale))).toBe(cents);
        }
    });
});

describe('parseTypedWhole', () => {
    it.each([
        ['100', 100],
        ['1.000', 1_000],
        ['1,000', 1_000],
        [' 250 ', 250],
    ])('reads %s as %i', (text, value) => {
        expect(parseTypedWhole(text)).toBe(value);
    });

    it.each(['', '1,5', '10.50', '100,00', '-1', 'x'])('refuses %j', (text) => {
        expect(parseTypedWhole(text)).toBeNull();
    });
});
