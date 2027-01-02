import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { refusalFixture, reviewFixture, WEDDING_PRICES } from '@/components/admin/__fixtures__/priceTables';
import { type PriceTipContext, priceTips, refusalsWithoutField, unreadableTips } from '@/lib/priceTips';
import en from '@/messages/en.json';

const ctx: PriceTipContext = {
    t: createTranslator({ locale: 'en', messages: en, namespace: 'AdminPage' }) as unknown as PriceTipContext['t'],
    money: (minor) => (minor / 100).toFixed(2),
    refusalLine: ({ code }) => code,
    examplePrice: '29.90',
};
const right = (text: string) => ({ text, isError: false });
const wrong = (text: string) => ({ text, isError: true });

const CLASH = reviewFixture({
    refusals: [refusalFixture('MUST_COST_MORE', { product: 'INVITATION_QR', otherProduct: 'INVITATION' })],
    ranges: [
        { field: 'INVITATION', min: 2_999, max: 9_999, refusedBy: [] },
        { field: 'QR', min: 1_499, max: null, refusedBy: [] },
        { field: 'FEED_STEP', min: null, max: null, refusedBy: [] },
    ],
});

describe('priceTips', () => {
    it('says which prices work, with the highest only when it is near', () => {
        expect(priceTips(WEDDING_PRICES, reviewFixture(), null, ctx)).toEqual({
            invitation: right('Works from 29.99.'),
            qr: right('Works from 14.99 to 42.99.'),
            first: right('Works from 54.99.'),
            add: right('Works from 1.18.'),
        });
    });

    it('says an empty price is not sold', () => {
        const prices = { ...WEDDING_PRICES, invitationAmountMinor: null };
        expect(priceTips(prices, null, null, ctx).invitation).toEqual(right('Empty: not sold.'));
    });

    it('puts a clash under the price just typed, with the nearest one that works', () => {
        const prices = { ...WEDDING_PRICES, qrAmountMinor: 500 };
        const tips = priceTips(prices, CLASH, 'qr', ctx);
        expect(tips.qr).toEqual(wrong('At least 14.99. MUST_COST_MORE'));
        expect(tips.invitation).toEqual(right('Works from 29.99 to 99.99.'));
    });

    it('answers under the amount of a step when its guests were typed, and says only why when no amount works', () => {
        expect(priceTips(WEDDING_PRICES, CLASH, 'every', ctx).add).toEqual(wrong('MUST_COST_MORE'));
    });

    it('asks for the fields still empty', () => {
        const prices = { ...WEDDING_PRICES, storageBytes: null, feed: { ...WEDDING_PRICES.feed, every: null } };
        const refusals = [refusalFixture('INCOMPLETE', { field: 'STORAGE' }), refusalFixture('INCOMPLETE', { field: 'FEED_STEP' })];
        const tips = priceTips(prices, reviewFixture({ refusals, lines: [], ranges: [] }), null, ctx);
        expect(tips).toEqual({ storage: wrong('INCOMPLETE'), every: wrong('INCOMPLETE') });
    });

    it('says how far the guests have to go for one step', () => {
        const prices = { ...WEDDING_PRICES, feed: { ...WEDDING_PRICES.feed, to: 150 } };
        const review = reviewFixture({ refusals: [refusalFixture('INCOMPLETE', { field: 'FEED_TO' })], lines: [], ranges: [] });
        expect(priceTips(prices, review, 'to', ctx).to).toEqual(wrong('At least 200.'));
    });

    it('puts too many prices under the steps', () => {
        const review = reviewFixture({ refusals: [refusalFixture('TOO_MANY_SIZES')], lines: [], ranges: [] });
        expect(priceTips(WEDDING_PRICES, review, 'to', ctx).add).toEqual(wrong('TOO_MANY_SIZES'));
    });
});

describe('unreadableTips', () => {
    it('shows what each kind of field takes', () => {
        const tips = unreadableTips(['invitation', 'storage', 'to'], ctx);
        expect(tips.invitation).toEqual(wrong('Type a price like 29.90.'));
        expect(tips.storage?.isError).toBe(true);
        expect(tips.to?.text).toContain('1');
    });
});

describe('refusalsWithoutField', () => {
    it('leaves out what a field already says', () => {
        const campaign = refusalFixture('CAMPAIGN_PRICE_TOO_LOW');
        expect(refusalsWithoutField([refusalFixture('MUST_COST_MORE'), campaign, refusalFixture('INCOMPLETE')])).toEqual([campaign]);
    });
});
