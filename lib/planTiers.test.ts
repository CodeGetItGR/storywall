import { describe, expect, it } from 'vitest';

import { eventPlan, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import {
    defaultSelectedPlan,
    getOptionPriceDetails,
    isLitePlan,
    liveInitialOptions,
    openingStops,
    planAsksDate,
    planAsksVenue,
    qrPagePlans,
    resolveInitialOption,
    shortestInitialOption,
    splitLitePlans,
} from '@/lib/planTiers';

describe('openingStops', () => {
    it('shows one card per product: the one for the fewest guests', () => {
        expect(openingStops([...TABLE_PLANS].reverse()).map(({ code }) => code)).toEqual([
            'WEDDING_ALL_100',
            'WEDDING_QR_WISHBOOK',
            'WEDDING_WISHBOOK',
            'WEDDING_QR',
            'WEDDING_FEED_100',
            'WEDDING_INVITATION',
        ]);
    });

    it('keeps every plan made by hand, and the same product of another event type', () => {
        const byHand = [eventPlan('START', ['posts'], { maxMembers: 100 }), eventPlan('STORY', ['posts'], { maxMembers: 300 })];
        const baptism = eventPlan('BAPTISM_FEED_300', ['posts'], { product: 'FEED', maxMembers: 300, eventTypeKey: 'BAPTISM' });
        expect(openingStops([...byHand, TABLE_PLANS[1], baptism])).toHaveLength(4);
    });
});

describe('planAsksDate and planAsksVenue', () => {
    const asks = (moduleKeys: string[]) => {
        const plan = { requirements: planRequirementsOf(moduleKeys) };
        return { date: planAsksDate(plan), venue: planAsksVenue(plan) };
    };

    it('ask for both with posts, the date with the invitation, and neither for photos or wishes', () => {
        expect(asks(['posts', 'gallery'])).toEqual({ date: true, venue: true });
        expect(asks(['save_my_date'])).toEqual({ date: true, venue: false });
        expect(asks(['save_my_date', 'gallery'])).toEqual({ date: true, venue: false });
        expect(asks(['gallery'])).toEqual({ date: false, venue: false });
        expect(asks(['wishbook'])).toEqual({ date: false, venue: false });
    });

    it('ask until the plan is known', () => {
        for (const plan of [{ requirements: null }, undefined]) {
            expect(planAsksDate(plan)).toBe(true);
            expect(planAsksVenue(plan)).toBe(true);
        }
    });
});

function makeOption(overrides: Partial<CoverageOptionResponseDto> = {}): CoverageOptionResponseDto {
    return {
        id: 'opt-3',
        kind: 'INITIAL',
        months: 3,
        priceAmountMinor: 4_900,
        promoPriceAmountMinor: null,
        sortOrder: 0,
        active: true,
        ...overrides,
    };
}

function makePlan(overrides: Partial<PlanTierResponseDto> = {}): PlanTierResponseDto {
    return {
        id: 'wedding-start',
        code: 'WEDDING_START',
        scope: 'EVENT',
        name: 'START',
        description: null,
        sortOrder: 0,
        isDefault: true,
        isAssignable: true,
        isPublic: true,
        isGiftable: true,
        storageBytes: 1_000,
        maxMembers: 100,
        priceAmountMinor: 5_000,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        discountPercent: null,
        discountLabel: null,
        discountStartsAt: null,
        discountEndsAt: null,
        moduleKeys: [],
        paidModules: [],
        moduleConfigs: null,
        eventTypeKey: 'WEDDING',
        sharedGroupKey: null,
        initialOptions: [],
        extensionOptions: [],
        requirements: planRequirementsOf(overrides.moduleKeys ?? []),
        ...overrides,
    };
}

describe('plan durations', () => {
    const plan = makePlan({
        priceAmountMinor: null,
        initialOptions: [
            makeOption({ id: 'opt-6', months: 6, priceAmountMinor: 6_900, sortOrder: 0 }),
            makeOption({ id: 'opt-9', months: 9, priceAmountMinor: 8_900, sortOrder: 1 }),
            makeOption({ id: 'opt-3', months: 3, priceAmountMinor: 4_900, sortOrder: 1 }),
            makeOption({ id: 'opt-1', months: 1, priceAmountMinor: 1_900, sortOrder: 0, active: false }),
        ],
    });

    it('lists live durations by sort order, then length', () => {
        expect(liveInitialOptions(plan).map((option) => option.id)).toEqual(['opt-6', 'opt-3', 'opt-9']);
    });

    it('picks the shortest live duration', () => {
        expect(shortestInitialOption(plan)?.id).toBe('opt-3');
        expect(shortestInitialOption(makePlan())).toBeNull();
    });

    it('resolves the picked duration, falling back to the shortest', () => {
        expect(resolveInitialOption(plan, 'opt-9')?.id).toBe('opt-9');
        expect(resolveInitialOption(plan, undefined)?.id).toBe('opt-3');
        expect(resolveInitialOption(plan, 'opt-1')?.id).toBe('opt-3');
    });

    it("prices a duration after the plan's promotion", () => {
        const discounted = makePlan({ discountPercent: 10 });
        expect(getOptionPriceDetails(discounted, makeOption({ priceAmountMinor: 10_000 }))).toMatchObject({
            amountMinor: 9_000,
            listAmountMinor: 10_000,
            currency: 'EUR',
            discountActive: true,
        });
    });
});

describe('lite plans', () => {
    const wishbook = makePlan({ code: 'WISHBOOK', moduleKeys: ['qr_cards', 'wishbook'] });
    const qr = makePlan({ code: 'QR', moduleKeys: ['gallery', 'qr_cards'] });
    const start = makePlan({ code: 'START', moduleKeys: ['gallery', 'posts'] });
    const story = makePlan({ code: 'STORY', moduleKeys: ['gallery', 'posts', 'rsvp'] });

    it('calls a plan lite when it has no posts module', () => {
        expect(isLitePlan(wishbook)).toBe(true);
        expect(isLitePlan(start)).toBe(false);
    });

    it('splits full and lite plans, keeping the input order', () => {
        expect(splitLitePlans([wishbook, qr, start, story])).toEqual({ full: [start, story], lite: [wishbook, qr] });
        expect(splitLitePlans([])).toEqual({ full: [], lite: [] });
    });

    it('starts on the first full plan', () => {
        expect(defaultSelectedPlan([wishbook, qr, start, story], undefined)?.code).toBe('START');
    });

    it('starts on the plan asked for, even a lite one', () => {
        expect(defaultSelectedPlan([wishbook, qr, start], 'QR')?.code).toBe('QR');
    });

    it('ignores a code that is not offered', () => {
        expect(defaultSelectedPlan([wishbook, start], 'GONE')?.code).toBe('START');
    });

    it('falls back to the first plan when there are no full plans', () => {
        expect(defaultSelectedPlan([wishbook, qr], null)?.code).toBe('WISHBOOK');
        expect(defaultSelectedPlan([], null)).toBeUndefined();
    });

    it('picks the QR page plans: lite plans with the gallery, then the first full plan, else every full plan', () => {
        const bundle = makePlan({ code: 'BUNDLE', moduleKeys: ['gallery', 'qr_cards', 'wishbook'] });
        expect(qrPagePlans([wishbook, qr, bundle, start, story]).map((plan) => plan.code)).toEqual(['QR', 'BUNDLE', 'START']);
        expect(qrPagePlans([wishbook, start]).map((plan) => plan.code)).toEqual(['START']);
        expect(qrPagePlans([start, story]).map((plan) => plan.code)).toEqual(['START', 'STORY']);
        expect(qrPagePlans([wishbook])).toEqual([]);
        // The combinations with the invitation are sold on its own pages.
        const combined = ['INVITATION_QR', 'INVITATION_QR_BOOK'].map((product) =>
            makePlan({ code: product, product, moduleKeys: ['gallery', 'save_my_date'], requirements: qr.requirements }),
        );
        expect(qrPagePlans([qr, ...combined, bundle, start]).map((plan) => plan.code)).toEqual(['QR', 'BUNDLE', 'START']);
    });
});
