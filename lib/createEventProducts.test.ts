import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COMBINATION_PLANS, eventPlan, eventPlanOptions, PRODUCTION_PLANS, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import { guestChips } from '@/lib/createEventPlanChoice';
import {
    boughtPlan,
    extrasAfterTap,
    groupOfPlan,
    groupPrice,
    groupSizes,
    planAfterGroup,
    planGroups,
    resolveCreateEventPlan,
    wizardGroups,
} from '@/lib/createEventProducts';
import { defaultSelectedPlan } from '@/lib/planTiers';

const codes = (plans: { code: string }[]) => plans.map((plan) => plan.code);
const feed = (code: string, maxMembers: number | null, sortOrder: number) => eventPlan(code, ['posts'], { maxMembers, sortOrder });

describe('planGroups', () => {
    it('gives one group per product on sale, always in the same order', () => {
        const groups = planGroups([...TABLE_PLANS].reverse());
        expect(groups.map((group) => group.id)).toEqual(['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'ALL']);
        expect(codes(groups[1].plans)).toEqual(['WEDDING_FEED_100', 'WEDDING_FEED_200', 'WEDDING_FEED_300']);
    });

    it('puts the combinations between the small products and all four, and changes nothing else', () => {
        const groups = planGroups(COMBINATION_PLANS);
        expect(groups.map((group) => group.id)).toEqual([
            'INVITATION',
            'FEED',
            'QR',
            'WISHBOOK',
            'QR_WISHBOOK',
            'INVITATION_QR',
            'INVITATION_BOOK',
            'INVITATION_QR_BOOK',
            'ALL',
        ]);
        expect(groups.filter((group) => !group.id.startsWith('INVITATION_'))).toEqual(planGroups(TABLE_PLANS));
        expect(resolveCreateEventPlan(COMBINATION_PLANS, { planCode: '', product: 'INVITATION_QR' })?.code).toBe('WEDDING_INVITATION_QR');
        expect(resolveCreateEventPlan(COMBINATION_PLANS, { planCode: '', product: null })?.code).toBe('WEDDING_FEED_100');
    });

    it.each([
        ['INVITATION_QR', 'WEDDING_INVITATION'],
        ['INVITATION_QR_BOOK', 'WEDDING_INVITATION_BOOK'],
    ] as const)('stays on the invitation when its mix is no longer sold: %s', (product, code) => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION_QR' && plan.product !== 'INVITATION_QR_BOOK' && plan.product !== 'ALL');
        expect(resolveCreateEventPlan(plans, { planCode: 'WEDDING_' + product, product })?.code).toBe(code);
    });

    it('leaves out what is not on sale', () => {
        expect(planGroups([eventPlan('QR', ['gallery'])]).map((group) => group.id)).toEqual(['QR']);
        expect(planGroups([])).toEqual([]);
    });

    it('gives a plan of no product a group of its own, last', () => {
        const groups = planGroups([eventPlan('ODD', ['rsvp']), eventPlan('QR', ['gallery']), eventPlan('OTHER', [])]);
        expect(groups.map((group) => [group.product, codes(group.plans)])).toEqual([
            ['QR', ['QR']],
            [null, ['ODD']],
            [null, ['OTHER']],
        ]);
        expect(new Set(groups.map((group) => group.id)).size).toBe(3);
    });
});

describe('wizardGroups', () => {
    it('sells the invitation with its extras as one, first, and the rest as before', () => {
        const groups = wizardGroups(COMBINATION_PLANS);
        expect(groups.map((group) => group.id)).toEqual(['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK']);
        expect(groups[0].base?.code).toBe('WEDDING_INVITATION');
        expect(codes(groups[0].plans)).toEqual([
            'WEDDING_INVITATION',
            'WEDDING_INVITATION_QR',
            'WEDDING_INVITATION_BOOK',
            'WEDDING_INVITATION_QR_BOOK',
            'WEDDING_ALL_100',
            'WEDDING_ALL_200',
            'WEDDING_ALL_300',
        ]);
        expect(groups.slice(1).every((group) => group.base === null)).toBe(true);
    });

    it('changes nothing where the invitation alone is not sold', () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION');
        expect(wizardGroups(plans)).toEqual(planGroups(plans).map((group) => ({ ...group, base: null })));
    });

    it('gives a second invitation made by hand a button of its own', () => {
        const big = { ...eventPlan('BIG', ['save_my_date', 'schedule', 'rsvp']), initialOptions: eventPlanOptions('BIG', [[12, 12000]]) };
        const groups = wizardGroups([...COMBINATION_PLANS, big]);
        expect(new Set(groups.map(({ id }) => id)).size).toBe(groups.length);
        expect(groupOfPlan(groups, 'BIG')).toMatchObject({ id: 'plan:BIG', plans: [{ code: 'BIG' }] });
        expect(boughtPlan([...COMBINATION_PLANS, big], big, big.initialOptions[0]).plan?.code).toBe('BIG');
    });

    it('leaves a mix no tick can reach on its own', () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product === 'INVITATION' || plan.product === 'INVITATION_QR_BOOK');
        expect(wizardGroups(plans).map((group) => group.id)).toEqual(['INVITATION', 'INVITATION_QR_BOOK']);
    });
});

const byCode = (plans: typeof COMBINATION_PLANS, code: string) => plans.find((plan) => plan.code === code);
const repriced = (code: string, durations: [number, number][]) =>
    COMBINATION_PLANS.map((plan) => (plan.code === code ? { ...plan, initialOptions: eventPlanOptions(code, durations) } : plan));

describe('boughtPlan', () => {
    const bought = (plans: typeof COMBINATION_PLANS, code: string) => {
        const plan = byCode(plans, code);
        const { plan: found, option } = boughtPlan(plans, plan, plan?.initialOptions[0] ?? null);
        return [found?.code, option?.id];
    };

    it.each(['WEDDING_INVITATION', 'WEDDING_INVITATION_QR', 'WEDDING_ALL_200', 'WEDDING_FEED_200', 'WEDDING_QR'])('keeps %s', (code) => {
        expect(bought(COMBINATION_PLANS, code)).toEqual([code, `${code}-12`]);
    });

    it('takes the full package when the mix costs more', () => {
        expect(bought(repriced('WEDDING_INVITATION_QR_BOOK', [[12, 15000]]), 'WEDDING_INVITATION_QR_BOOK')).toEqual([
            'WEDDING_ALL_100',
            'WEDDING_ALL_100-12',
        ]);
    });

    it('leaves a plan sold for other lengths as it is', () => {
        const plans = repriced('WEDDING_INVITATION_QR', [
            [3, 5000],
            [12, 11900],
        ]);
        expect(bought(plans, 'WEDDING_INVITATION_QR')).toEqual(['WEDDING_INVITATION_QR', 'WEDDING_INVITATION_QR-3']);
        expect(groupOfPlan(wizardGroups(plans), 'WEDDING_INVITATION_QR')?.id).toBe('INVITATION_QR');
    });

    it('has nothing to say without a plan', () => {
        expect(boughtPlan(COMBINATION_PLANS, undefined, null)).toEqual({ plan: undefined, option: null });
    });
});

describe('extrasAfterTap', () => {
    it('ticks and unticks', () => {
        expect(extrasAfterTap(COMBINATION_PLANS, [], 'qr', [], 12)).toEqual(['qr']);
        expect(extrasAfterTap(COMBINATION_PLANS, ['qr', 'wishbook'], 'qr', [], 12)).toEqual(['wishbook']);
    });

    it('brings back what was ticked before Social Feed', () => {
        expect(extrasAfterTap(COMBINATION_PLANS, ['socialFeed'], 'socialFeed', ['qr', 'wishbook'], 12)).toEqual(['qr', 'wishbook']);
        expect(extrasAfterTap(COMBINATION_PLANS, ['socialFeed'], 'socialFeed', [], 12)).toEqual([]);
    });

    it('drops them all when they would lead straight back to Social Feed', () => {
        const plans = repriced('WEDDING_INVITATION_QR_BOOK', [[12, 15000]]);
        expect(extrasAfterTap(plans, ['socialFeed'], 'socialFeed', ['qr', 'wishbook'], 12)).toEqual([]);
        expect(extrasAfterTap(plans, ['socialFeed'], 'socialFeed', ['qr'], 12)).toEqual(['qr']);
    });
});

describe('groupSizes', () => {
    const sizesOf = (plans: Parameters<typeof planGroups>[0]) => groupSizes(planGroups(plans)[0]);

    it('asks nothing for one plan', () => {
        expect(sizesOf([feed('A', 100, 0)])).toEqual({ kind: 'none' });
    });

    it('asks the guests while each plan takes more than the one before', () => {
        expect(sizesOf([feed('A', 100, 0), feed('B', 200, 1), feed('C', null, 2)])).toEqual({
            kind: 'guests',
            chips: [
                { planCode: 'A', kind: 'upTo', count: 100 },
                { planCode: 'B', kind: 'upTo', count: 200 },
                { planCode: 'C', kind: 'moreThan', count: 200 },
            ],
        });
    });

    it.each([
        ['no limits', [null, null]],
        ['equal limits', [100, 100]],
        ['falling limits', [200, 100]],
        ['no limit on a smaller plan', [null, 100]],
    ])('offers the plans by name with %s', (_name, limits) => {
        const sizes = sizesOf(limits.map((limit, index) => feed(`P${index}`, limit, index)));
        expect(sizes.kind === 'names' && codes(sizes.plans)).toEqual(['P0', 'P1']);
    });

    it('never asks guests for plans that take none', () => {
        const sizes = sizesOf([eventPlan('S', ['gallery'], { maxMembers: 10 }), eventPlan('L', ['gallery'], { maxMembers: 20, sortOrder: 1 })]);
        expect(sizes.kind).toBe('names');
    });
});

describe('groupPrice', () => {
    beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') }));
    afterEach(() => vi.useRealTimers());

    const priceOf = (plans: Parameters<typeof planGroups>[0]) => groupPrice(planGroups(plans)[0]);

    it('is the cheapest duration of the cheapest plan, "from" when there are more prices', () => {
        const dear = feed('B', 200, 1);
        const cheap = {
            ...feed('A', 100, 0),
            initialOptions: eventPlanOptions('A', [
                [12, 8900],
                [6, 7900],
            ]),
        };
        expect(priceOf([dear, cheap])).toEqual({ amountMinor: 7900, currency: 'EUR', from: true });
    });

    it('needs no "from" with one price', () => {
        expect(priceOf([feed('A', 100, 0)])).toEqual({ amountMinor: 9900, currency: 'EUR', from: false });
        expect(priceOf([feed('A', 100, 0), feed('B', 200, 1)])).toEqual({ amountMinor: 9900, currency: 'EUR', from: false });
    });

    it('counts a sale only while it runs', () => {
        const plan = { ...feed('A', 100, 0), discountPercent: 50, discountEndsAt: '2026-12-30T12:00:00Z' };
        expect(priceOf([plan])?.amountMinor).toBe(4950);
        vi.setSystemTime(new Date('2026-12-30T13:00:00Z'));
        expect(priceOf([plan])?.amountMinor).toBe(9900);
    });
});

describe('resolveCreateEventPlan', () => {
    const pick = (planCode: string, product: Parameters<typeof resolveCreateEventPlan>[1]['product']) =>
        resolveCreateEventPlan(TABLE_PLANS, { planCode, product })?.code;

    it('takes the plan asked for, whatever the product says', () => {
        expect(pick('WEDDING_QR', 'ALL')).toBe('WEDDING_QR');
    });

    it("takes the product's first plan when no plan is asked for, or it is no longer on sale", () => {
        expect(pick('', 'ALL')).toBe('WEDDING_ALL_100');
        expect(pick('GONE', 'INVITATION')).toBe('WEDDING_INVITATION');
    });

    it("falls back to today's default when the type does not sell the product", () => {
        expect(pick('', null)).toBe('WEDDING_FEED_100');
        const only = [eventPlan('QR', ['gallery']), feed('F', 100, 1)];
        expect(resolveCreateEventPlan(only, { planCode: '', product: 'INVITATION' })?.code).toBe('F');
        expect(resolveCreateEventPlan([], { planCode: '', product: 'QR' })).toBeUndefined();
    });
});

describe('planAfterGroup', () => {
    const groups = planGroups(TABLE_PLANS);
    const plan = (code: string) => TABLE_PLANS.find((entry) => entry.code === code);

    it('keeps the guest limit when the new product has it', () => {
        expect(planAfterGroup(groups[5], plan('WEDDING_FEED_200'))?.code).toBe('WEDDING_ALL_200');
    });

    it("takes the new product's first plan otherwise", () => {
        expect(planAfterGroup(groups[1], plan('WEDDING_QR'))?.code).toBe('WEDDING_FEED_100');
        expect(planAfterGroup(groups[0], plan('WEDDING_ALL_300'))?.code).toBe('WEDDING_INVITATION');
        expect(planAfterGroup(groups[1], undefined)?.code).toBe('WEDDING_FEED_100');
    });
});

describe("production's plans today", () => {
    const types = [...new Set(PRODUCTION_PLANS.map((plan) => plan.eventTypeKey))];

    it.each(types)('gives %s one product, with the guest buttons and the default of now', (type) => {
        const plans = PRODUCTION_PLANS.filter((plan) => plan.eventTypeKey === type);
        const groups = planGroups(plans);
        expect(groups.map((group) => group.id)).toEqual(['FEED']);

        const sizes = groupSizes(groups[0]);
        expect(sizes.kind === 'guests' ? sizes.chips : []).toEqual(guestChips(plans));
        expect(sizes.kind).not.toBe('names');
        expect(resolveCreateEventPlan(plans, { planCode: '', product: null })).toBe(defaultSelectedPlan(plans, ''));
        expect(groupOfPlan(groups, plans[0].code)).toBe(groups[0]);
    });
});
