import { describe, expect, it } from 'vitest';

import { WEDDING_LINES } from '@/components/admin/__fixtures__/priceTables';
import { isInPackage, isInStops, pricePackages, priceStops } from '@/lib/pricePackages';

const without = (...products: string[]) => WEDDING_LINES.filter(({ product }) => !products.includes(product));

describe('pricePackages', () => {
    it('shows how each package without Social Feed comes out', () => {
        const packages = pricePackages(WEDDING_LINES);
        expect(packages.map(({ product, amountMinor }) => [product, amountMinor])).toEqual([
            ['INVITATION_QR', 8_999],
            ['INVITATION_BOOK', 8_099],
            ['QR_WISHBOOK', 4_499],
            ['INVITATION_QR_BOOK', 10_199],
        ]);
        expect(packages[3]).toMatchObject({
            parts: [
                { part: 'invitation', amountMinor: 6_999 },
                { part: 'qr', amountMinor: 2_999 },
                { part: 'wishbook', amountMinor: 1_999 },
            ],
            sumMinor: 11_997,
            percent: 15,
        });
    });

    it('has only the packages that are sold', () => {
        const lines = without('QR', 'INVITATION_QR', 'QR_WISHBOOK', 'INVITATION_QR_BOOK');
        expect(pricePackages(lines).map(({ product }) => product)).toEqual(['INVITATION_BOOK']);
    });
});

describe('priceStops', () => {
    it('puts Social Feed alone and all four side by side for each number of guests', () => {
        const { percent, stops } = priceStops(WEDDING_LINES);
        expect(percent).toBe(15);
        expect(stops).toHaveLength(5);
        expect(stops[4]).toEqual({ guests: 500, feedMinor: 7_999, sumMinor: 14_998, allMinor: 12_699 });
    });

    it('has Social Feed alone when there is no invitation', () => {
        expect(priceStops(without('ALL'))).toMatchObject({ percent: null, stops: [{ guests: 100, sumMinor: null, allMinor: null }, {}, {}, {}, {}] });
    });
});

describe('what a field is part of', () => {
    it('lights the packages with its product', () => {
        const [invitationAndQr, invitationAndBook] = pricePackages(WEDDING_LINES);
        expect(isInPackage('qr', invitationAndQr)).toBe(true);
        expect(isInPackage('qr', invitationAndBook)).toBe(false);
        expect(isInPackage(null, invitationAndQr)).toBe(false);
        expect(['invitation', 'from', 'first', 'every', 'add', 'to'].every((key) => isInStops(key as 'to'))).toBe(true);
        expect(isInStops('qr')).toBe(false);
        expect(isInStops(null)).toBe(false);
    });
});
