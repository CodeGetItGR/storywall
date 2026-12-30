import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { noticeFixture, refusalFixture } from '@/components/admin/__fixtures__/priceTables';
import { ApiError } from '@/lib/api/client';
import type { PriceTableRefusalCode } from '@/lib/api/types';
import { planDisplayName } from '@/lib/planNames';
import { planProblemLines } from '@/lib/planProblems';
import {
    priceTableErrorLines,
    priceTableNoticeLines,
    priceTableRefusalLines,
    type PriceTableTextContext,
    staleEventTypes,
} from '@/lib/priceTableText';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function context(locale: 'en' | 'el' = 'en'): PriceTableTextContext {
    const messages = locale === 'en' ? en : el;
    const t = createTranslator({ locale, messages, namespace: 'AdminPage.plans' }) as unknown as PriceTableTextContext['t'];
    const names = createTranslator({ locale, messages, namespace: 'PlanNames' });
    const money = (minor: number, currency: string) => `${currency} ${(minor / 100).toFixed(2)}`;
    return {
        t,
        money,
        planName: (product, guests) =>
            planDisplayName(
                { name: '', product, maxMembers: guests },
                { product: (key) => names(`products.${key}`), sized: (name, count) => names('sized', { product: name, count }) },
            ),
        oldPlanName: (code) => (code === 'PRO' ? 'Pro' : code),
        problemLines: (problems) => planProblemLines(problems, { t, money, moduleName: (key) => key }),
    };
}

const FEED_100 = { product: 'FEED', guests: 100 } as const;
const ALL_100 = { product: 'ALL', guests: 100 } as const;

describe('priceTableRefusalLines', () => {
    it.each<[string, Parameters<typeof refusalFixture>, string]>([
        ['NO_PRICES', ['NO_PRICES'], 'Add at least one price.'],
        ['PRODUCT_NOT_AVAILABLE', ['PRODUCT_NOT_AVAILABLE', { product: 'WISHBOOK' }], "Digital guest book can't be sold for this event type."],
        ['STORAGE_MISSING', ['STORAGE_MISSING', FEED_100], 'Add storage for Social Feed, up to 100 guests.'],
        ['GUESTS_INVALID', ['GUESTS_INVALID', { product: 'FEED' }], 'Add a different number of guests for each size.'],
        [
            'PRICE_TOO_LOW',
            ['PRICE_TOO_LOW', { product: 'QR', kind: 'INITIAL', minimumAmountMinor: 50, currency: 'EUR' }],
            'QR Photo Upload: The price for 12 months is too low to charge. The minimum is EUR 0.50.',
        ],
        [
            'PRICE_TOO_LOW, 12 more',
            ['PRICE_TOO_LOW', { product: 'QR', kind: 'EXTENSION', minimumAmountMinor: 50, currency: 'EUR' }],
            'QR Photo Upload, 12 more months: The price for 12 months is too low to charge. The minimum is EUR 0.50.',
        ],
        [
            'CAMPAIGN_PRICE_TOO_LOW',
            ['CAMPAIGN_PRICE_TOO_LOW', { product: 'QR', kind: 'INITIAL', minimumAmountMinor: 50, currency: 'EUR', campaignName: 'Spring' }],
            'The campaign “Spring” makes QR Photo Upload too cheap to charge. The minimum is EUR 0.50.',
        ],
        [
            'CAMPAIGN_PRICE_TOO_LOW on a restore',
            ['CAMPAIGN_PRICE_TOO_LOW', { planCode: 'PRO', minimumAmountMinor: 50, currency: 'EUR', campaignName: 'Spring' }],
            'The campaign “Spring” makes Pro too cheap to charge. The minimum is EUR 0.50.',
        ],
        [
            'MUST_COST_MORE',
            ['MUST_COST_MORE', { ...ALL_100, otherProduct: 'FEED', otherGuests: 100 }],
            'All four together, up to 100 guests must cost more than Social Feed, up to 100 guests.',
        ],
        [
            'NEEDS_MORE_STORAGE',
            ['NEEDS_MORE_STORAGE', { ...ALL_100, otherProduct: 'QR' }],
            'All four together, up to 100 guests needs at least as much storage as QR Photo Upload.',
        ],
        ['NO_OLD_PLANS', ['NO_OLD_PLANS'], 'There are no old plans to restore.'],
        ['NOTHING_TO_COPY', ['NOTHING_TO_COPY'], 'There are no prices to copy.'],
    ])('says %s in words', (_name, refusal, line) => {
        expect(priceTableRefusalLines([refusalFixture(...refusal)], context())).toEqual([line]);
    });

    it('says why an old plan cannot come back', () => {
        const refusal = refusalFixture('OLD_PLAN_NOT_SELLABLE', {
            planCode: 'PRO',
            problems: [{ code: 'NO_DURATION', moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null }],
        });
        expect(priceTableRefusalLines([refusal], context())).toEqual(["Pro can't go back on sale.", en.AdminPage.plans.durations.empty]);
    });

    it('says the same thing once and never swallows a code it does not know', () => {
        const twice = [refusalFixture('GUESTS_INVALID', FEED_100), refusalFixture('GUESTS_INVALID', ALL_100)];
        expect(priceTableRefusalLines(twice, context())).toHaveLength(1);
        expect(priceTableRefusalLines([refusalFixture('SOMETHING_NEW' as PriceTableRefusalCode)], context())).toEqual(['SOMETHING_NEW']);
    });

    it('is Greek for a Greek reader', () => {
        const refusal = refusalFixture('MUST_COST_MORE', { ...ALL_100, otherProduct: 'FEED', otherGuests: 100 });
        expect(priceTableRefusalLines([refusal], context('el'))).toEqual([
            'Η τιμή για «Και τα 4 μαζί, έως 100 καλεσμένοι» πρέπει να είναι μεγαλύτερη από «Social Feed, έως 100 καλεσμένοι».',
        ]);
    });
});

describe('priceTableNoticeLines', () => {
    it('gathers the products without a price for 12 more months in one line', () => {
        const lines = priceTableNoticeLines(
            [
                noticeFixture('NO_PRICE', { product: 'WISHBOOK' }),
                noticeFixture('NO_EXTENSION_PRICE', { product: 'QR' }),
                noticeFixture('NO_EXTENSION_PRICE', FEED_100),
                noticeFixture('ALL_NOT_CHEAPER', { guests: 100 }),
                noticeFixture('ALL_NOT_CHEAPER', { guests: 200 }),
                noticeFixture('PAID_EVENTS_WITHOUT_UPGRADE', { count: 1 }),
            ],
            context(),
        );
        expect(lines).toEqual([
            'Digital guest book has no price.',
            'All four together, up to 100 guests: costs no less than buying them apart.',
            'All four together, up to 200 guests: costs no less than buying them apart.',
            '1 paid event will have no upgrade.',
            'No price for 12 more months: QR Photo Upload; Social Feed, up to 100 guests.',
        ]);
    });
});

describe('priceTableErrorLines', () => {
    it('reads the refusals of a save, and the stale answer', () => {
        const refused = new ApiError(409, { errorCode: 5235, details: { refusals: [refusalFixture('NO_PRICES')] } });
        expect(priceTableErrorLines(refused, context())).toEqual(['Add at least one price.']);
        const stale = new ApiError(409, { errorCode: 5236, details: { eventTypes: ['WEDDING'] } });
        expect(priceTableErrorLines(stale, context())).toEqual(['The prices changed since you opened them. Check them again.']);
        expect(staleEventTypes(stale)).toEqual(['WEDDING']);
    });

    it('leaves every other error to the usual message', () => {
        expect(priceTableErrorLines(new ApiError(500, {}), context())).toEqual([]);
        expect(priceTableErrorLines(new ApiError(409, { errorCode: 5235 }), context())).toEqual([]);
        expect(staleEventTypes(new ApiError(500, {}))).toBeNull();
    });
});
