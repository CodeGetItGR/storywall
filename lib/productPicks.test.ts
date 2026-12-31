import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COMBINATION_PLANS, eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { picksAfterTap, priceTablePlans, productPicks, soldPart } from '@/lib/productPicks';
import { pickedPrice, productOf, SINGLE_PRODUCTS, type SingleProduct } from '@/lib/site/combinations';

const without = (...products: string[]) => COMBINATION_PLANS.filter((plan) => !products.includes(plan.product ?? ''));
const change = (code: string, changed: Partial<PlanTierResponseDto>) =>
    COMBINATION_PLANS.map((plan) => (plan.code === code ? { ...plan, ...changed } : plan));

describe('priceTablePlans', () => {
    it('is every plan of a price table with its price', () => {
        const sold = priceTablePlans(COMBINATION_PLANS)!;
        expect(sold).toHaveLength(COMBINATION_PLANS.length);
        expect(sold.find(({ plan }) => plan.code === 'WEDDING_FEED_200')).toMatchObject({
            product: 'FEED',
            guests: 200,
            amountMinor: 11900,
            currency: 'EUR',
            option: { id: 'WEDDING_FEED_200-12' },
        });
    });

    it('is null while an older plan is on sale beside them', () => {
        expect(priceTablePlans([...COMBINATION_PLANS, eventPlan('GRADUATION', ['save_my_date', 'posts'])])).toBeNull();
        expect(priceTablePlans([])).toBeNull();
    });

    it('is null while something that can be picked has no price', () => {
        // The price tables of before: no invitation with QR photos.
        expect(priceTablePlans(TABLE_PLANS)).toBeNull();
        expect(priceTablePlans(COMBINATION_PLANS.filter(({ code }) => code !== 'WEDDING_ALL_300'))).toBeNull();
        // One nobody can pick, because Social Feed isn't sold alone.
        expect(priceTablePlans(without('FEED'))).toBeNull();
    });

    it('is null while a plan is sold for another length', () => {
        const both = eventPlanOptions('WEDDING_QR', [
            [6, 3900],
            [12, 5900],
        ]);
        expect(priceTablePlans(change('WEDDING_QR', { initialOptions: both }))).toBeNull();
        expect(priceTablePlans(change('WEDDING_QR', { initialOptions: both.slice(0, 1) }))).toBeNull();
    });

    it('needs only the mixes of what the event type sells', () => {
        expect(priceTablePlans(COMBINATION_PLANS.filter(({ product }) => product === 'QR'))).toHaveLength(1);
        expect(priceTablePlans(without('FEED', 'ALL'))).toHaveLength(7);
        expect(priceTablePlans(without('INVITATION', 'INVITATION_QR', 'INVITATION_BOOK', 'INVITATION_QR_BOOK', 'ALL'))).toHaveLength(6);
    });
});

describe('every mix of a price table', () => {
    const sold = priceTablePlans(COMBINATION_PLANS)!;
    const mixes = Array.from({ length: 15 }, (_, mask) => SINGLE_PRODUCTS.filter((_product, index) => (mask + 1) & (1 << index)));

    it.each(mixes.map((picked) => [picked.join(' + '), picked] as const))('finds the plan and the price of %s', (_name, picked) => {
        for (const guests of [100, 200, 300]) {
            const price = pickedPrice(sold, picked, guests)!;
            expect(price.sold.product).toBe(productOf(picked));
            expect(price.sold.guests).toBe(picked.includes('FEED') ? guests : null);
            expect(price.parts!.reduce((sum, { amountMinor }) => sum + amountMinor, 0) - price.discountMinor).toBe(price.sold.amountMinor);
        }
    });
});

describe('productPicks', () => {
    const sold = priceTablePlans(COMBINATION_PLANS)!;
    const rows = (picked: SingleProduct[], guests: number | null = null) =>
        productPicks(sold, picked, guests).map(({ product, state, amountMinor, from }) => [product, state, amountMinor, from]);

    it('gives each product its own price, Social Feed the lowest until it is picked', () => {
        expect(rows(['INVITATION'])).toEqual([
            ['INVITATION', 'picked', 7500, false],
            ['FEED', 'offered', 8900, true],
            ['QR', 'offered', 5900, false],
            ['WISHBOOK', 'offered', 4900, false],
        ]);
    });

    it('includes QR photos and the guest book in Social Feed, at the price for its guests', () => {
        expect(rows(['FEED'], 200)).toEqual([
            ['INVITATION', 'offered', 7500, false],
            ['FEED', 'picked', 11900, false],
            ['QR', 'included', 5900, false],
            ['WISHBOOK', 'included', 4900, false],
        ]);
        // The editor asks for no number of guests.
        expect(rows(['INVITATION', 'FEED'])[1]).toEqual(['FEED', 'picked', 8900, true]);
    });

    it('says no "from" with one number of guests', () => {
        const one = COMBINATION_PLANS.filter(({ maxMembers }) => maxMembers === null || maxMembers === 100);
        expect(productPicks(priceTablePlans(one)!, [], null).map(({ from }) => from)).toEqual([false, false, false, false]);
    });

    it('leaves out what the event type does not sell', () => {
        const few = priceTablePlans(
            COMBINATION_PLANS.filter(({ product }) => product === 'QR' || product === 'WISHBOOK' || product === 'QR_WISHBOOK'),
        );
        expect(productPicks(few!, ['QR'], null).map(({ product }) => product)).toEqual(['QR', 'WISHBOOK']);
    });

    describe('during a sale', () => {
        beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') }));
        afterEach(() => vi.useRealTimers());

        it('takes it off that product, and off the total of what has it', () => {
            const sale = { discountPercent: 50, discountEndsAt: '2026-12-31T10:00:00Z' };
            const plans = COMBINATION_PLANS.map((plan) => (plan.product === 'QR' ? { ...plan, ...sale } : plan));
            const live = priceTablePlans(plans)!;
            expect(productPicks(live, [], null)[2].amountMinor).toBe(2950);
            // The two alone now cost less than together: no discount is shown, and never a negative one.
            expect(pickedPrice(live, ['INVITATION', 'QR'], null)).toMatchObject({ discountMinor: 0, sold: { amountMinor: 11900 } });
        });
    });
});

describe('picksAfterTap', () => {
    it('adds and takes out', () => {
        expect(picksAfterTap(['INVITATION'], 'QR', [])).toEqual(['INVITATION', 'QR']);
        expect(picksAfterTap(['QR'], 'INVITATION', [])).toEqual(['INVITATION', 'QR']);
        expect(picksAfterTap(['INVITATION', 'QR'], 'INVITATION', [])).toEqual(['QR']);
    });

    it('takes in what Social Feed brings, and gives back what was picked before it', () => {
        expect(picksAfterTap(['INVITATION', 'QR', 'WISHBOOK'], 'FEED', [])).toEqual(['INVITATION', 'FEED']);
        expect(picksAfterTap(['INVITATION', 'FEED'], 'FEED', ['INVITATION', 'QR'])).toEqual(['INVITATION', 'QR']);
        // The invitation was taken out since: only what Social Feed brought is given back.
        expect(picksAfterTap(['FEED'], 'FEED', ['INVITATION', 'WISHBOOK'])).toEqual(['WISHBOOK']);
    });

    it('never takes out the last one, nor one that comes with Social Feed', () => {
        expect(picksAfterTap(['INVITATION'], 'INVITATION', [])).toEqual(['INVITATION']);
        expect(picksAfterTap(['FEED'], 'FEED', [])).toEqual(['FEED']);
        expect(picksAfterTap(['FEED'], 'QR', [])).toEqual(['FEED']);
    });
});

describe('soldPart', () => {
    it('is the product itself while it is sold', () => {
        expect(soldPart(COMBINATION_PLANS, 'ALL')).toEqual({ product: 'ALL', missing: [] });
        expect(soldPart(COMBINATION_PLANS, null)).toEqual({ product: null, missing: [] });
        // Nothing is known before the plans are there.
        expect(soldPart([], 'ALL')).toEqual({ product: 'ALL', missing: [] });
    });

    it('names what the event type does not sell, and keeps the rest', () => {
        const noFeed = without('FEED', 'ALL');
        expect(soldPart(noFeed, 'ALL')).toEqual({ product: 'INVITATION', missing: ['FEED'] });
        expect(soldPart(noFeed, 'FEED')).toEqual({ product: null, missing: ['FEED'] });
        expect(soldPart([eventPlan('OLD', ['posts', 'gallery'])], 'QR_WISHBOOK')).toEqual({ product: null, missing: ['QR', 'WISHBOOK'] });
    });

    it('says nothing is missing where only the mix has no price', () => {
        expect(soldPart(TABLE_PLANS, 'INVITATION_QR')).toEqual({ product: 'INVITATION_QR', missing: [] });
    });
});
