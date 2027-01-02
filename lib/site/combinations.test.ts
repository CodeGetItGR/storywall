import { describe, expect, it } from 'vitest';

import { guestStops, isIncluded, pickedPrice, productOf, productParts, SINGLE_PRODUCTS, type SingleProduct, soldFor } from '@/lib/site/combinations';
import { SITE_PRODUCTS, type SiteProduct } from '@/lib/site/products';

const sold = (product: SiteProduct, amountMinor: number, guests: number | null = null) => ({ product, guests, amountMinor, currency: 'EUR' });

// A wedding's prices (docs/superpowers/specs/2026-12-31-prices-per-event-type-design.md, section 3).
const FEED = [5999, 6499, 6999, 7499, 7999];
const ALL = [10999, 11499, 11899, 12299, 12699];
const WEDDING = [
    sold('INVITATION', 6999),
    sold('QR', 2999),
    sold('WISHBOOK', 1999),
    ...FEED.map((amount, index) => sold('FEED', amount, (index + 1) * 100)),
    sold('QR_WISHBOOK', 4499),
    sold('INVITATION_QR', 8999),
    sold('INVITATION_BOOK', 8099),
    sold('INVITATION_QR_BOOK', 10199),
    ...ALL.map((amount, index) => sold('ALL', amount, (index + 1) * 100)),
];

describe('productOf', () => {
    it.each<[SingleProduct[], SiteProduct | null]>([
        [[], null],
        [['INVITATION'], 'INVITATION'],
        [['QR', 'INVITATION'], 'INVITATION_QR'],
        [['INVITATION', 'WISHBOOK'], 'INVITATION_BOOK'],
        [['QR', 'WISHBOOK'], 'QR_WISHBOOK'],
        [['WISHBOOK', 'QR', 'INVITATION'], 'INVITATION_QR_BOOK'],
        [['FEED'], 'FEED'],
        // Social Feed brings the two, ticked or not.
        [['FEED', 'QR'], 'FEED'],
        [['FEED', 'QR', 'WISHBOOK'], 'FEED'],
        [['INVITATION', 'FEED'], 'ALL'],
        [['INVITATION', 'FEED', 'QR', 'WISHBOOK'], 'ALL'],
    ])('%j is %s', (picked, product) => {
        expect(productOf(picked)).toBe(product);
    });

    it('comes back to every product from its parts', () => {
        for (const product of SITE_PRODUCTS) expect(productOf(productParts(product))).toBe(product);
    });
});

describe('isIncluded', () => {
    it('is QR photos and the guest book, with Social Feed', () => {
        const included = (picked: SingleProduct[]) => SINGLE_PRODUCTS.filter((product) => isIncluded(product, picked));
        expect(included(['INVITATION', 'FEED'])).toEqual(['QR', 'WISHBOOK']);
        expect(included(['INVITATION', 'QR'])).toEqual([]);
    });
});

describe('soldFor', () => {
    it('takes the smallest that fits the guests', () => {
        expect(soldFor(WEDDING, 'FEED', null)?.guests).toBe(100);
        expect(soldFor(WEDDING, 'FEED', 100)?.guests).toBe(100);
        expect(soldFor(WEDDING, 'FEED', 101)?.guests).toBe(200);
        expect(soldFor(WEDDING, 'FEED', 501)).toBeNull();
    });

    it('takes any number where there is no guest limit', () => {
        expect(soldFor(WEDDING, 'QR', 2000)?.amountMinor).toBe(2999);
    });

    it('has the stops of a slider in order', () => {
        expect(guestStops([...WEDDING].reverse(), 'ALL')).toEqual([100, 200, 300, 400, 500]);
        expect(guestStops(WEDDING, 'QR')).toEqual([]);
    });
});

describe('pickedPrice', () => {
    it.each<[SingleProduct[], number | null, number, number]>([
        [['INVITATION'], null, 6999, 0],
        [['INVITATION', 'QR'], null, 8999, 999],
        [['INVITATION', 'WISHBOOK'], null, 8099, 899],
        [['QR', 'WISHBOOK'], null, 4499, 499],
        [['INVITATION', 'QR', 'WISHBOOK'], null, 10199, 1798],
        [['FEED'], 300, 6999, 0],
        [['INVITATION', 'FEED'], 100, 10999, 1999],
        [['INVITATION', 'FEED', 'QR'], 500, 12699, 2299],
    ])('%j for %s guests', (picked, guests, total, discountMinor) => {
        expect(pickedPrice(WEDDING, picked, guests)).toMatchObject({ sold: { amountMinor: total }, discountMinor });
    });

    it('says what each costs alone', () => {
        expect(pickedPrice(WEDDING, ['INVITATION', 'FEED'], 200)?.parts).toEqual([
            { product: 'INVITATION', amountMinor: 6999 },
            { product: 'FEED', amountMinor: 6499 },
        ]);
    });

    it('compares nothing when one of them is not sold alone', () => {
        const noInvitation = WEDDING.filter(({ product }) => product !== 'INVITATION');
        expect(pickedPrice(noInvitation, ['INVITATION', 'QR'], null)).toMatchObject({ sold: { amountMinor: 8999 }, parts: null, discountMinor: 0 });
    });

    it('has no price for what is not sold together', () => {
        expect(pickedPrice([sold('INVITATION', 6999), sold('QR', 2999)], ['INVITATION', 'QR'], null)).toBeNull();
        expect(pickedPrice(WEDDING, [], null)).toBeNull();
    });

    it('never shows a discount below zero', () => {
        const dear = [sold('INVITATION', 1000), sold('QR', 1000), sold('INVITATION_QR', 2500)];
        expect(pickedPrice(dear, ['INVITATION', 'QR'], null)?.discountMinor).toBe(0);
    });
});
