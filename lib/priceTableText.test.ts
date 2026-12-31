import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { refusalFixture } from '@/components/admin/__fixtures__/priceTables';
import { ApiError } from '@/lib/api/client';
import type { PriceTableRefusalCode } from '@/lib/api/types';
import { planProblemLines } from '@/lib/planProblems';
import { priceTableErrorLines, priceTableRefusalLines, type PriceTableTextContext, staleEventTypes } from '@/lib/priceTableText';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function context(locale: 'en' | 'el' = 'en'): PriceTableTextContext {
    const messages = locale === 'en' ? en : el;
    const t = createTranslator({ locale, messages, namespace: 'AdminPage.plans' }) as unknown as PriceTableTextContext['t'];
    const names = createTranslator({ locale, messages, namespace: 'AdminPage.eventTypesPage.products' });
    const sized = createTranslator({ locale, messages, namespace: 'PlanNames' });
    const money = (minor: number, currency: string) => `${currency} ${(minor / 100).toFixed(2)}`;
    return {
        t,
        money,
        planName: (product, guests) => (guests === null ? names(product) : sized('sized', { product: names(product), count: guests })),
        oldPlanName: (code) => (code === 'PRO' ? 'Pro' : code),
        problemLines: (problems) => planProblemLines(problems, { t, money, moduleName: (key) => key }),
    };
}

const ALL_100 = { product: 'ALL', guests: 100 } as const;

describe('priceTableRefusalLines', () => {
    it.each<[string, Parameters<typeof refusalFixture>, string]>([
        ['NO_PRICES', ['NO_PRICES'], 'Add at least one price.'],
        ['PRODUCT_NOT_AVAILABLE', ['PRODUCT_NOT_AVAILABLE', { product: 'WISHBOOK' }], "Wishbook can't be sold for this event type."],
        ['INCOMPLETE', ['INCOMPLETE', { field: 'FEED_TO' }], 'Fill this in.'],
        ['TOO_MANY_SIZES', ['TOO_MANY_SIZES'], 'At most 10 prices. Use bigger steps.'],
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
            'All four, up to 100 guests must cost at least 5€ more than Social Feed, up to 100 guests.',
        ],
        [
            'MUST_COST_MORE between two sizes',
            ['MUST_COST_MORE', { ...ALL_100, guests: 200, otherProduct: 'ALL', otherGuests: 100 }],
            'More guests must cost more, also for all four.',
        ],
        ['NO_OLD_PLANS', ['NO_OLD_PLANS'], 'There are no old plans to restore.'],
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
        const twice = [refusalFixture('INCOMPLETE', { field: 'STORAGE' }), refusalFixture('INCOMPLETE', { field: 'FEED_TO' })];
        expect(priceTableRefusalLines(twice, context())).toHaveLength(1);
        expect(priceTableRefusalLines([refusalFixture('SOMETHING_NEW' as PriceTableRefusalCode)], context())).toEqual(['SOMETHING_NEW']);
    });

    it('is Greek for a Greek reader', () => {
        const refusal = refusalFixture('MUST_COST_MORE', { ...ALL_100, otherProduct: 'FEED', otherGuests: 100 });
        expect(priceTableRefusalLines([refusal], context('el'))).toEqual([
            'Όλα μαζί, έως 100 καλεσμένοι: πρέπει να κοστίζει τουλάχιστον 5€ περισσότερο από Social Feed, έως 100 καλεσμένοι.',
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

    it('starts each reason with its event type when the shared prices were refused', () => {
        const refusals = ['WEDDING', 'BIRTHDAY'].map((eventType) => refusalFixture('NO_PRICES', { eventType }));
        const refused = new ApiError(409, { errorCode: 5235, details: { refusals } });
        expect(priceTableErrorLines(refused, context(), (key) => key.toLowerCase())).toEqual([
            'wedding: Add at least one price.',
            'birthday: Add at least one price.',
        ]);
    });

    it('leaves every other error to the usual message', () => {
        expect(priceTableErrorLines(new ApiError(500, {}), context())).toEqual([]);
        expect(priceTableErrorLines(new ApiError(409, { errorCode: 5235 }), context())).toEqual([]);
        expect(staleEventTypes(new ApiError(500, {}))).toBeNull();
    });
});
