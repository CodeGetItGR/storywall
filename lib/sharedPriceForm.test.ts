import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { PRICE_SETTINGS, priceTableFixture, reviewFixture, WEDDING_LINES } from '@/components/admin/__fixtures__/priceTables';
import { isSharedPriceChanged, readSharedPriceForm, sharedPriceFields, sharedPriceForm, sharedPriceRows } from '@/lib/sharedPriceForm';
import { sharedPriceTip, type SharedPriceTipContext, unreadableSharedTip } from '@/lib/sharedPriceTips';
import en from '@/messages/en.json';

const { prices } = PRICE_SETTINGS;

describe('sharedPriceForm', () => {
    it('has the fields of its block', () => {
        expect(sharedPriceForm(prices, 'wishbook', 'el')).toEqual({ wishbookAmountMinor: '19,99' });
        expect(sharedPriceForm(prices, 'discounts', 'en')).toEqual({ twoPercent: '10', threePercent: '15', withFeedPercent: '15' });
    });

    it('sends every number, with the block as typed', () => {
        const read = readSharedPriceForm({ twoPercent: '12%', threePercent: '15', withFeedPercent: '20' }, prices, 'discounts');
        expect(read).toEqual({ prices: { ...prices, twoPercent: 12, withFeedPercent: 20 }, unreadable: [] });
        expect(isSharedPriceChanged(read.prices!, prices)).toBe(true);
        expect(isSharedPriceChanged({ ...prices }, prices)).toBe(false);
    });

    it('refuses an empty number and one out of its limits', () => {
        const typed = { twoPercent: '', threePercent: '60', withFeedPercent: '15' };
        expect(readSharedPriceForm(typed, prices, 'discounts')).toEqual({ prices: null, unreadable: ['twoPercent', 'threePercent'] });
        expect(readSharedPriceForm({ extensionPercent: '0' }, prices, 'extension').unreadable).toEqual(['extensionPercent']);
    });
});

describe('sharedPriceRows', () => {
    const cheaper = reviewFixture({
        lines: WEDDING_LINES.map((line) => (line.product === 'INVITATION_QR' ? { ...line, priceAmountMinor: 8_499 } : line)),
    });

    it("shows each event type's prices now and after", () => {
        const [{ eventType, cells }] = sharedPriceRows('discounts', [priceTableFixture()], [cheaper]);
        expect(eventType).toBe('WEDDING');
        expect(cells).toEqual([
            { product: 'INVITATION_QR', beforeMinor: 8_999, afterMinor: 8_499, isFrom: false },
            { product: 'INVITATION_QR_BOOK', beforeMinor: 10_199, afterMinor: 10_199, isFrom: false },
            { product: 'ALL', beforeMinor: 10_999, afterMinor: 10_999, isFrom: true },
        ]);
    });

    it('is about 12 more months in the last block', () => {
        const [{ cells }] = sharedPriceRows('extension', [priceTableFixture()], [reviewFixture()]);
        expect(cells[0]).toEqual({ product: 'INVITATION', beforeMinor: 4_199, afterMinor: 4_199, isFrom: false });
    });
});

describe('sharedPriceTip', () => {
    const ctx: SharedPriceTipContext = {
        t: createTranslator({ locale: 'en', messages: en, namespace: 'AdminPage' }) as unknown as SharedPriceTipContext['t'],
        money: (minor) => (minor / 100).toFixed(2),
        eventTypeName: (key) => key.toLowerCase(),
        examplePrice: '19.90',
    };
    const [wishbook] = sharedPriceFields('wishbook');
    const [two] = sharedPriceFields('discounts');
    const tip = (field: typeof two, value: number, min: number | null, max: number | null, refusedBy: string[] = []) =>
        sharedPriceTip(field, { ...prices, [field.key]: value }, [{ field: field.field, min, max, refusedBy }], ctx);

    it('says which numbers work', () => {
        expect(tip(two, 10, 0, 34)).toEqual({ text: 'Works up to 34%.', isError: false });
        expect(tip(two, 10, 0, 59)).toBeNull();
        expect(tip(wishbook, 1_999, 899, 4_099)).toEqual({ text: 'Works from 8.99 to 40.99.', isError: false });
        expect(tip(wishbook, 1_999, 899, null)).toEqual({ text: 'Works from 8.99.', isError: false });
        expect(sharedPriceTip(two, prices, [], ctx)).toBeNull();
    });

    it('names the event types that stop a number', () => {
        expect(tip(two, 50, 0, 34, ['BIRTHDAY'])).toEqual({ text: 'At most 34%, because of birthday.', isError: true });
        expect(tip(wishbook, 100, 899, null, ['WEDDING', 'BIRTHDAY'])).toEqual({
            text: 'At least 8.99, because of wedding, birthday.',
            isError: true,
        });
        expect(tip(wishbook, 100, null, null)).toEqual({ text: "Doesn't work with the other numbers.", isError: true });
    });

    it('shows what an unreadable field takes', () => {
        expect(unreadableSharedTip(wishbook, ctx)).toEqual({ text: 'Type a price like 19.90.', isError: true });
        expect(unreadableSharedTip(two, ctx).text).toContain('59');
    });
});
