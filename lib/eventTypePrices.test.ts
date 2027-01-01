import { describe, expect, it } from 'vitest';

import { GB, NEW_PRICE_TABLE, priceTableFixture, reviewFixture, rowsOf, WEDDING_LINES } from '@/components/admin/__fixtures__/priceTables';
import { changedPriceCount, eventsKeepingSpace, eventTypePrices, eventTypeState } from '@/lib/eventTypePrices';

describe('eventTypeState', () => {
    it('says what the event type sells', () => {
        const onSale = priceTableFixture();
        expect(eventTypeState({ isEnabled: true }, onSale)).toBe('ON_SALE');
        expect(eventTypeState({ isEnabled: false }, onSale)).toBe('HIDDEN');
        expect(eventTypeState({ isEnabled: true }, NEW_PRICE_TABLE)).toBe('OLD_PLANS');
        expect(eventTypeState({ isEnabled: true }, { ...NEW_PRICE_TABLE, oldPlans: [] })).toBe('NOT_ON_SALE');
    });
});

describe('eventTypePrices', () => {
    it('reads a row of the list from what is on sale', () => {
        expect(eventTypePrices(priceTableFixture())).toEqual({
            invitation: 6_999,
            qr: 2_999,
            storageBytes: 100 * GB,
            wishbook: 1_999,
            feed: { amountMinor: 5_999, fewest: 100, most: 500, isFrom: true },
            all: { amountMinor: 10_999, fewest: 100, most: 500, isFrom: true, savesMinor: 1_999 },
        });
    });

    it('leaves out a product that is not sold, and the saving with it', () => {
        const rows = rowsOf(WEDDING_LINES.filter(({ product }) => product !== 'INVITATION' && product !== 'QR'));
        expect(eventTypePrices(priceTableFixture({ rows }))).toMatchObject({ invitation: null, qr: null, all: { savesMinor: null } });
    });

    it('is nothing before the first save, or after the old plans came back', () => {
        expect(eventTypePrices(NEW_PRICE_TABLE)).toBeNull();
        expect(eventTypePrices(priceTableFixture({ status: 'OFF_SALE' }))).toBeNull();
    });
});

describe('changedPriceCount', () => {
    it('counts prices that change, start or stop, and never Wishbook alone', () => {
        const table = priceTableFixture();
        expect(changedPriceCount(table, WEDDING_LINES)).toBe(0);
        const lines = WEDDING_LINES.filter(({ product, guests }) => !(product === 'FEED' && guests === 500)).map((line) =>
            line.product === 'QR' || line.product === 'WISHBOOK' ? { ...line, priceAmountMinor: 100 } : line,
        );
        expect(changedPriceCount(table, lines)).toBe(2);
        // The first time every price but Wishbook's is new.
        expect(changedPriceCount(NEW_PRICE_TABLE, WEDDING_LINES)).toBe(WEDDING_LINES.length - 1);
    });
});

describe('eventsKeepingSpace', () => {
    it('counts the paid events of plans that shrink', () => {
        const values = { priceAmountMinor: 2_999, extensionPriceAmountMinor: 1_799 };
        const change = (paidEvents: number, before: number, after: number) => ({
            code: 'X',
            product: 'QR' as const,
            guests: null,
            paidEvents,
            before: { ...values, storageBytes: before * GB },
            after: { ...values, storageBytes: after * GB },
        });
        expect(eventsKeepingSpace(reviewFixture({ changed: [change(3, 100, 50), change(4, 50, 100), change(2, 100, 99)] }))).toBe(5);
    });
});
