// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { checkPrices, DEFAULT_RULES, percentOf, readArguments } from './check-prices.mjs';

type Sold = [product: string, guests: number | null, cents: number];

// The owner's wedding prices, 2026-12-31.
const WEDDING: Sold[] = [
    ['INVITATION', null, 6999],
    ['FEED', 100, 5999],
    ['FEED', 200, 6499],
    ['QR', null, 2999],
    ['WISHBOOK', null, 1999],
    ['QR_WISHBOOK', null, 4499],
    ['INVITATION_QR', null, 8999],
    ['INVITATION_BOOK', null, 8099],
    ['INVITATION_QR_BOOK', null, 10199],
    ['ALL', 100, 10999],
    ['ALL', 200, 11499],
];
const plan = ([product, maxMembers, cents]: Sold, eventTypeKey = 'WEDDING') => ({
    code: `${eventTypeKey}_${product}_${maxMembers}`,
    scope: 'EVENT',
    isPublic: true,
    isAssignable: true,
    eventTypeKey,
    product: product as string | null,
    maxMembers,
    storageBytes: 100 * 1024 ** 3,
    initialOptions: [{ months: 12, priceAmountMinor: cents }],
    extensionOptions: [{ months: 12, priceAmountMinor: percentOf(cents, 60) }],
});
const type = (eventTypeKey: string, isEnabled = true) => ({ eventTypeKey, isEnabled });
const check = (
    planTiers: ReturnType<typeof plan>[],
    eventTypes = [type('WEDDING')],
    rules = DEFAULT_RULES,
): { lines: string[]; problems: string[] }[] => checkPrices({ planTiers, eventTypes }, rules);
const problems = (...given: Parameters<typeof check>) => check(...given).flatMap((found) => found.problems);

describe('checkPrices', () => {
    it("passes the owner's wedding prices, and prints each", () => {
        const [wedding] = check(WEDDING.map((sold) => plan(sold)));
        expect(wedding.problems).toEqual([]);
        expect(wedding.lines).toHaveLength(WEDDING.length);
        expect(wedding.lines).toContain('INVITATION_QR          89.99  100 GB  (apart 99.98)');
    });

    it('fails on a package price that is off, or missing', () => {
        const changed = WEDDING.map((sold) => plan(sold[0] === 'INVITATION_QR' ? ['INVITATION_QR', null, 9999] : sold));
        expect(problems(changed)).toEqual(['INVITATION_QR costs 99.99 and should cost 89.99']);
        expect(problems(WEDDING.filter(([product, guests]) => product !== 'ALL' || guests !== 200).map((sold) => plan(sold)))).toEqual([
            'ALL 200 is not on sale (should be 114.99)',
        ]);
    });

    it('fails on a package with something in it that is not sold alone', () => {
        expect(problems(WEDDING.filter(([product]) => product !== 'WISHBOOK').map((sold) => plan(sold)))).toEqual([
            'QR_WISHBOOK is on sale, but not everything in it is',
            'INVITATION_BOOK is on sale, but not everything in it is',
            'INVITATION_QR_BOOK is on sale, but not everything in it is',
        ]);
    });

    it('fails on an event type with no prices, and on an older plan', () => {
        const types = [type('WEDDING'), type('BIRTHDAY'), type('PARTY', false)];
        const old = { ...plan(['ALL', 300, 17900], 'BIRTHDAY'), code: 'START', product: null };
        expect(problems([...WEDDING.map((sold) => plan(sold)), old], types)).toEqual(['the older plan START is still on sale', 'it has no prices']);
        // Not for sale any more: nothing to say about it.
        expect(problems([...WEDDING.map((sold) => plan(sold)), { ...old, eventTypeKey: 'WEDDING', isPublic: false }])).toEqual([]);
    });

    it('fails on the price of 12 more months', () => {
        const qr = { ...plan(['QR', null, 2999]), extensionOptions: [{ months: 12, priceAmountMinor: 1500 }] };
        expect(problems([qr])).toEqual(['12 more months of QR cost 15.00 and should cost 17.99']);
    });

    it('checks with the percentages it is given', () => {
        expect(
            problems(
                WEDDING.map((sold) => plan(sold)),
                [type('WEDDING')],
                { ...DEFAULT_RULES, feed: 20 },
            ),
        ).toHaveLength(2);
    });
});

describe('readArguments', () => {
    it('reads the server and the percentages', () => {
        const { url, rules } = readArguments(['https://api.example.test', '--two', '12']);
        expect(url.href).toBe('https://api.example.test/api/config');
        expect(rules).toEqual({ ...DEFAULT_RULES, two: 12 });
    });

    it('refuses what it does not understand', () => {
        expect(() => readArguments([])).toThrow('address');
        expect(() => readArguments(['https://api.example.test', '--tow', '12'])).toThrow('--tow');
        expect(() => readArguments(['https://api.example.test', '--two', 'x'])).toThrow('--two');
    });
});
