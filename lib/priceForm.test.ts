import { describe, expect, it } from 'vitest';

import { GB, NO_PRICES, refusalFixture, WEDDING_PRICES } from '@/components/admin/__fixtures__/priceTables';
import { hasPrices, isPriceFormChanged, missingKeys, priceForm, priceFormValues, readPriceForm, rebasePriceForm } from '@/lib/priceForm';

const form = priceForm(WEDDING_PRICES, 'en');

describe('priceForm', () => {
    it('writes each number as the reader types it', () => {
        expect(form).toEqual({ invitation: '69.99', qr: '29.99', storage: '100', from: '100', first: '59.99', every: '100', add: '5', to: '500' });
        expect(priceForm(WEDDING_PRICES, 'el').invitation).toBe('69,99');
        expect(Object.values(priceForm(NO_PRICES, 'en')).join('')).toBe('');
    });
});

describe('readPriceForm', () => {
    it('gives back the prices it was filled with', () => {
        expect(readPriceForm(form, WEDDING_PRICES, 'en')).toEqual({ prices: WEDDING_PRICES, unreadable: [] });
    });

    it('takes a comma or a dot, and an empty field as not sold', () => {
        const { prices } = readPriceForm({ ...form, invitation: '49,9', qr: ' ', storage: '1.5' }, WEDDING_PRICES, 'en');
        expect(prices).toMatchObject({ invitationAmountMinor: 4_990, qrAmountMinor: null, storageBytes: 1.5 * GB });
    });

    it('names what it cannot read and asks for nothing', () => {
        const typed = { ...form, invitation: 'abc', first: '0', every: '1.5', to: '1000001' };
        expect(readPriceForm(typed, WEDDING_PRICES, 'en')).toEqual({ prices: null, unreadable: ['invitation', 'first', 'every', 'to'] });
    });

    it('keeps the exact space of a field nobody touched', () => {
        const saved = { ...WEDDING_PRICES, storageBytes: 3 * GB + 1 };
        const shown = priceForm(saved, 'en');
        expect(shown.storage).toBe('3');
        expect(readPriceForm({ ...shown, qr: '20' }, saved, 'en').prices?.storageBytes).toBe(3 * GB + 1);
    });
});

describe('isPriceFormChanged', () => {
    it('is about what the field says, not the spaces around it', () => {
        expect(isPriceFormChanged(form, WEDDING_PRICES, 'en')).toBe(false);
        expect(isPriceFormChanged({ ...form, qr: ' 29.99 ' }, WEDDING_PRICES, 'en')).toBe(false);
        expect(isPriceFormChanged({ ...form, qr: '' }, WEDDING_PRICES, 'en')).toBe(true);
    });
});

describe('hasPrices', () => {
    it('is false only when nothing at all is typed', () => {
        expect(hasPrices(NO_PRICES)).toBe(false);
        expect(hasPrices({ ...NO_PRICES, storageBytes: GB })).toBe(true);
    });
});

describe('rebasePriceForm', () => {
    it("keeps what was typed and takes the rest from somebody else's save", () => {
        const theirs = { ...WEDDING_PRICES, invitationAmountMinor: 7_999, qrAmountMinor: 3_499 };
        expect(rebasePriceForm({ ...form, qr: '25' }, WEDDING_PRICES, theirs, 'en')).toMatchObject({ invitation: '79.99', qr: '25' });
    });
});

describe('missingKeys', () => {
    it('finds the empty fields a refusal is about', () => {
        const values = { ...priceFormValues(WEDDING_PRICES), every: null };
        expect(missingKeys(values, refusalFixture('INCOMPLETE', { field: 'FEED_STEP' }))).toEqual(['every']);
        expect(missingKeys(values, refusalFixture('INCOMPLETE', { field: 'FEED_TO' }))).toEqual([]);
        expect(missingKeys(values, refusalFixture('NO_PRICES'))).toEqual([]);
    });
});
