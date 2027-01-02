import { describe, expect, it } from 'vitest';

import { COMBINATION_PLANS, eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import {
    extrasOfPlan,
    invitationBase,
    invitationExtras,
    invitationVariants,
    pickedExtras,
    type PricedExtraId,
    pricedExtraItems,
    tableExtras,
    toggleExtra,
    upgradeExtras,
} from '@/lib/invitationExtras';
import { priceTablePlans } from '@/lib/productPicks';

const codeOf = (plans: PlanTierResponseDto[], picked: PricedExtraId[], months?: number) => invitationExtras(plans, picked, { months })?.plan.code;
const tags = (plans: PlanTierResponseDto[], picked: PricedExtraId[] = []) =>
    invitationExtras(plans, picked)?.extras.map(({ id, state, amountMinor }) => [id, state, amountMinor]);

// The invitation 75, with QR 119, with the guest book 109, with both 129, all four from 139.
describe('invitationExtras', () => {
    it('prices each extra as what it adds to the invitation', () => {
        expect(tags(COMBINATION_PLANS)).toEqual([
            ['qr', 'offered', 4400],
            ['wishbook', 'offered', 3400],
            ['socialFeed', 'offered', 6400],
        ]);
    });

    it.each<[PricedExtraId[], string]>([
        [[], 'WEDDING_INVITATION'],
        [['qr'], 'WEDDING_INVITATION_QR'],
        [['wishbook'], 'WEDDING_INVITATION_BOOK'],
        [['qr', 'wishbook'], 'WEDDING_INVITATION_QR_BOOK'],
        [['socialFeed'], 'WEDDING_ALL_100'],
        [['socialFeed', 'qr'], 'WEDDING_ALL_100'],
    ])('buys the cheapest plan with everything picked: %j', (picked, code) => {
        expect(codeOf(COMBINATION_PLANS, picked)).toBe(code);
    });

    it('includes QR photos and the guest book in Social Feed', () => {
        expect(tags(COMBINATION_PLANS, ['qr', 'socialFeed'])).toEqual([
            ['qr', 'included', 4400],
            ['wishbook', 'included', 3400],
            ['socialFeed', 'picked', 6400],
        ]);
    });

    it('stays on a full package made by hand, also one with fewer tools than the others', () => {
        const [invitation] = COMBINATION_PLANS;
        const small = eventPlan('START', ['save_my_date', 'posts', 'gallery'], { maxMembers: 100, initialOptions: eventPlanOptions('START', [[12, 12900]]) });
        const large = eventPlan('STORY', ['save_my_date', 'posts', 'gallery', 'wishbook'], {
            maxMembers: 300,
            initialOptions: eventPlanOptions('STORY', [[12, 17900]]),
        });
        const plans = [invitation, small, large];
        expect(invitationExtras(plans, ['socialFeed'])?.plan).toBe(small);
        expect(invitationExtras(plans, ['socialFeed'], { keep: large })).toMatchObject({ plan: large, baseMinor: 7500, totalMinor: 17900 });
        expect(invitationExtras(plans, ['socialFeed'], { keep: large })?.extras).toEqual([
            { id: 'socialFeed', state: 'picked', amountMinor: 10400, currency: 'EUR' },
        ]);
    });

    it('says the total, and what it saves against the prices shown', () => {
        // 75 + 44 + 34 = 153, sold for 129.
        expect(invitationExtras(COMBINATION_PLANS, ['qr', 'wishbook'])).toMatchObject({ totalMinor: 12900, savingMinor: 2400, currency: 'EUR' });
        expect(invitationExtras(COMBINATION_PLANS, ['socialFeed'])).toMatchObject({ totalMinor: 13900, savingMinor: 0 });
    });

    it('never charges more than all four', () => {
        const plans = COMBINATION_PLANS.map((plan) =>
            plan.product === 'INVITATION_QR_BOOK' ? { ...plan, initialOptions: eventPlanOptions(plan.code, [[12, 15000]]) } : plan,
        );
        expect(invitationExtras(plans, ['qr', 'wishbook'])).toMatchObject({ plan: { code: 'WEDDING_ALL_100' }, totalMinor: 13900 });
        expect(tags(plans, ['qr', 'wishbook'])).toEqual([
            ['qr', 'picked', 4400],
            ['wishbook', 'picked', 3400],
            ['socialFeed', 'included', 6400],
        ]);
    });

    it('adds up when two together cost more than apart', () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product !== 'ALL').map((plan) =>
            plan.product === 'INVITATION_QR_BOOK' ? { ...plan, initialOptions: eventPlanOptions(plan.code, [[12, 16000]]) } : plan,
        );
        expect(tags(plans, ['qr', 'wishbook'])).toEqual([
            ['qr', 'picked', 4400],
            ['wishbook', 'picked', 4100],
        ]);
        expect(invitationExtras(plans, ['qr', 'wishbook'])).toMatchObject({ totalMinor: 16000, savingMinor: 0 });
    });

    it("doesn't offer an extra without a price of its own", () => {
        expect(tags(TABLE_PLANS)).toEqual([['socialFeed', 'offered', 6400]]);
        expect(tags(TABLE_PLANS.filter((plan) => plan.product !== 'ALL'))).toEqual([]);
        expect(codeOf(TABLE_PLANS, ['qr'])).toBe('WEDDING_INVITATION');
    });

    it("doesn't offer a pair nobody sells", () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product !== 'ALL' && plan.product !== 'INVITATION_QR_BOOK');
        expect(tags(plans, ['qr'])).toEqual([['qr', 'picked', 4400]]);
        // Both were picked before the pair left the sale: the first stays.
        expect(codeOf(plans, ['qr', 'wishbook'])).toBe('WEDDING_INVITATION_QR');
    });

    it('stays on the length asked for, and on 12 months otherwise', () => {
        const plans = COMBINATION_PLANS.map((plan) =>
            plan.product === 'ALL' || plan.product === 'INVITATION'
                ? { ...plan, initialOptions: eventPlanOptions(plan.code, plan.product === 'ALL' ? [[6, 9900], [12, 13900]] : [[6, 5000], [12, 7500]]) }
                : plan,
        );
        expect(invitationExtras(plans, ['socialFeed'], { months: 6 })).toMatchObject({ totalMinor: 9900, months: 6 });
        expect(invitationExtras(plans, ['qr'], { months: 6 })?.extras.map(({ id }) => id)).toEqual(['socialFeed']);
        expect(invitationExtras(plans, ['socialFeed'])).toMatchObject({ totalMinor: 13900, months: 12 });
    });

    it('starts on the shortest length when nothing sells 12 months', () => {
        const plans = [eventPlan('INV', ['save_my_date'], { product: 'INVITATION', initialOptions: eventPlanOptions('INV', [[6, 5000], [3, 4000]]) })];
        expect(invitationExtras(plans, [])).toMatchObject({ totalMinor: 4000, months: 3 });
    });

    it('keeps the size picked, as long as it has what is picked and nothing else', () => {
        const large = COMBINATION_PLANS.find((plan) => plan.code === 'WEDDING_ALL_300');
        expect(invitationExtras(COMBINATION_PLANS, ['socialFeed'], { keep: large })).toMatchObject({
            plan: { code: 'WEDDING_ALL_300' },
            totalMinor: 19900,
            savingMinor: 0,
        });
        expect(invitationExtras(COMBINATION_PLANS, [], { keep: large })?.plan.code).toBe('WEDDING_INVITATION');
    });

    it('never names less than a tap adds, when two together have no price of their own', () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION_QR_BOOK').map((plan) =>
            plan.product === 'ALL' ? { ...plan, initialOptions: eventPlanOptions(plan.code, [[12, 19900]]) } : plan,
        );
        expect(tags(plans)).toEqual([
            ['qr', 'offered', 4400],
            ['wishbook', 'offered', 3400],
            ['socialFeed', 'offered', 12400],
        ]);
        // 119 now, 199 with the guest book too.
        expect(tags(plans, ['qr'])![1]).toEqual(['wishbook', 'offered', 8000]);
        expect(invitationExtras(plans, ['qr', 'wishbook'])?.totalMinor).toBe(19900);
    });

    it('is not mixed with a plan sold for lengths the invitation is not, which stays on sale by itself', () => {
        const alone = eventPlan('SMALL', ['save_my_date'], { initialOptions: eventPlanOptions('SMALL', [[6, 5000], [12, 7500]]) });
        const start = eventPlan('START', ['save_my_date', 'posts'], { initialOptions: eventPlanOptions('START', [[12, 9900], [24, 14900]]) });
        expect(tags([alone, start])).toEqual([['socialFeed', 'offered', 2400]]);
        expect(invitationVariants([alone, start])).toEqual([alone]);
    });

    it('is nothing where the invitation alone has no price', () => {
        expect(invitationExtras(COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION'), [])).toBeNull();
        expect(invitationExtras([], [])).toBeNull();
    });
});

describe('extrasOfPlan', () => {
    it.each<[string, PricedExtraId[]]>([
        ['WEDDING_INVITATION', []],
        ['WEDDING_INVITATION_QR', ['qr']],
        ['WEDDING_INVITATION_QR_BOOK', ['qr', 'wishbook']],
        ['WEDDING_ALL_200', ['socialFeed']],
    ])('reads what is picked from the plan: %s', (code, picked) => {
        expect(extrasOfPlan(COMBINATION_PLANS, COMBINATION_PLANS.find((plan) => plan.code === code)!)).toEqual(picked);
    });
});

describe('toggleExtra', () => {
    it('adds and takes out one, always in the same order', () => {
        expect(toggleExtra(['wishbook'], 'qr')).toEqual(['qr', 'wishbook']);
        expect(toggleExtra(['qr', 'socialFeed'], 'socialFeed')).toEqual(['qr']);
    });
});

describe('invitationVariants', () => {
    it('is the invitation with every mix of its extras, not the other products', () => {
        expect(invitationVariants(COMBINATION_PLANS).map(({ product }) => product)).toEqual([
            'INVITATION',
            'ALL',
            'ALL',
            'ALL',
            'INVITATION_QR',
            'INVITATION_BOOK',
            'INVITATION_QR_BOOK',
        ]);
    });

    it('leaves out a mix its extras can not reach, and everything without an invitation alone', () => {
        const pairOnly = COMBINATION_PLANS.filter((plan) => ['INVITATION', 'INVITATION_QR_BOOK'].includes(plan.product ?? ''));
        expect(invitationVariants(pairOnly).map(({ product }) => product)).toEqual(['INVITATION']);
        expect(invitationVariants(COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION'))).toEqual([]);
    });
});

describe('plans made by hand', () => {
    const table = COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION_QR_BOOK');
    const byHand = (code: string, modules: string[], price: number) => ({
        ...eventPlan(code, modules),
        initialOptions: eventPlanOptions(code, [[12, price]]),
    });
    const isOwn = (plan: ReturnType<typeof byHand>) => !invitationVariants([...table, plan]).includes(plan);

    it('stay on sale by themselves where no tick reaches them', () => {
        expect(isOwn(byHand('BIG', ['save_my_date', 'schedule', 'rsvp', 'wishlist'], 12000))).toBe(true);
        expect(isOwn(byHand('DEARER', ['save_my_date', 'schedule', 'gallery'], 14000))).toBe(true);
        expect(isOwn(byHand('PAIR', ['save_my_date', 'schedule', 'gallery', 'wishbook'], 12900))).toBe(false);
    });

    it('are not the invitation alone when an extra is in them', () => {
        const cheap = byHand('CHEAP', ['save_my_date', 'gallery'], 5000);
        expect(invitationBase([...table, { ...cheap, product: null }])?.code).toBe('WEDDING_INVITATION');
    });

    it('in another currency are not mixed in', () => {
        expect(isOwn({ ...byHand('DOLLARS', ['save_my_date', 'gallery', 'posts'], 5000), priceCurrency: 'USD' })).toBe(true);
    });
});

describe('invitationBase', () => {
    it('is the cheapest plan sold as the invitation alone', () => {
        expect(invitationBase(COMBINATION_PLANS)?.code).toBe('WEDDING_INVITATION');
        expect(invitationBase(COMBINATION_PLANS.filter((plan) => plan.product !== 'INVITATION'))).toBeUndefined();
    });
});

describe('upgradeExtras', () => {
    const plan = (code: string) => COMBINATION_PLANS.find((entry) => entry.code === code)!;
    const offer = (code: string, ...amounts: number[]) => ({
        planTierCode: code,
        currency: 'EUR',
        options: amounts.map((payableAmountMinor, index) => ({ coverageOptionId: `${code}-${index}`, months: 12 * (index + 1), payableAmountMinor })),
    });

    it('prices what the event lacks at what its host pays now, on the shortest length', () => {
        const offers = [
            offer('WEDDING_INVITATION_QR', 4400, 9000),
            offer('WEDDING_INVITATION_BOOK', 3400),
            offer('WEDDING_INVITATION_QR_BOOK', 5400),
            offer('WEDDING_ALL_200', 9400),
            offer('WEDDING_ALL_100', 6400),
        ];
        expect(upgradeExtras(plan('WEDDING_INVITATION').moduleKeys, offers, COMBINATION_PLANS)).toEqual([
            { id: 'qr', amountMinor: 4400, currency: 'EUR', planCode: 'WEDDING_INVITATION_QR', optionId: 'WEDDING_INVITATION_QR-0' },
            { id: 'wishbook', amountMinor: 3400, currency: 'EUR', planCode: 'WEDDING_INVITATION_BOOK', optionId: 'WEDDING_INVITATION_BOOK-0' },
            { id: 'socialFeed', amountMinor: 6400, currency: 'EUR', planCode: 'WEDDING_ALL_100', optionId: 'WEDDING_ALL_100-0' },
        ]);
    });

    it('keeps what the event has, and sells nothing it has', () => {
        const offers = [offer('WEDDING_INVITATION_BOOK', 100), offer('WEDDING_INVITATION_QR_BOOK', 1000), offer('WEDDING_ALL_100', 2000)];
        expect(upgradeExtras(plan('WEDDING_INVITATION_QR').moduleKeys, offers, COMBINATION_PLANS)).toMatchObject([
            { id: 'wishbook', planCode: 'WEDDING_INVITATION_QR_BOOK' },
            { id: 'socialFeed', planCode: 'WEDDING_ALL_100' },
        ]);
        expect(upgradeExtras(plan('WEDDING_ALL_100').moduleKeys, [offer('WEDDING_ALL_200', 3000)], COMBINATION_PLANS)).toEqual([]);
    });

    it('offers nothing beside a plan that has Social Feed, also one made by hand without the guest book', () => {
        const story = eventPlan('STORY', ['save_my_date', 'posts', 'gallery', 'wishbook', 'playlist']);
        expect(upgradeExtras(['save_my_date', 'posts', 'gallery'], [offer('STORY', 5000)], [story])).toEqual([]);
    });

    it('leaves out an extra that only Social Feed brings', () => {
        expect(upgradeExtras(plan('WEDDING_INVITATION').moduleKeys, [offer('WEDDING_ALL_100', 6400)], COMBINATION_PLANS).map(({ id }) => id)).toEqual([
            'socialFeed',
        ]);
    });

    it('offers the add-on of a tool where it costs no more than the bigger plan', () => {
        const addon = (code: string, grantsModuleKey: string, priceAmountMinor: number) => ({ code, grantsModuleKey, priceAmountMinor, priceCurrency: 'EUR' });
        const offers = [offer('WEDDING_INVITATION_QR', 4400), offer('WEDDING_INVITATION_BOOK', 3400), offer('WEDDING_ALL_100', 6400)];
        const owned = plan('WEDDING_INVITATION').moduleKeys;
        const addons = [addon('BOOK', 'wishbook', 1900), addon('PHOTOS', 'gallery', 5000), addon('POSTS', 'posts', 100)];
        expect(upgradeExtras(owned, offers, COMBINATION_PLANS, addons)).toEqual([
            { id: 'qr', amountMinor: 4400, currency: 'EUR', planCode: 'WEDDING_INVITATION_QR', optionId: 'WEDDING_INVITATION_QR-0' },
            { id: 'wishbook', amountMinor: 1900, currency: 'EUR', addonCode: 'BOOK' },
            { id: 'socialFeed', amountMinor: 6400, currency: 'EUR', planCode: 'WEDDING_ALL_100', optionId: 'WEDDING_ALL_100-0' },
        ]);
        // Its add-on stays where no bigger plan has it.
        expect(upgradeExtras(owned, [], COMBINATION_PLANS, addons).map(({ id }) => id)).toEqual(['qr', 'wishbook']);
        expect(upgradeExtras(plan('WEDDING_QR').moduleKeys, [], COMBINATION_PLANS, addons)).toEqual([]);
    });

    it('never asks more for one extra than for all of them', () => {
        const offers = [offer('WEDDING_INVITATION_QR', 4400), offer('WEDDING_INVITATION_BOOK', 3400), offer('WEDDING_ALL_100', 4000)];
        expect(upgradeExtras(plan('WEDDING_INVITATION').moduleKeys, offers, COMBINATION_PLANS)).toMatchObject([
            { id: 'qr', amountMinor: 4000, planCode: 'WEDDING_ALL_100' },
            { id: 'wishbook', amountMinor: 3400, planCode: 'WEDDING_INVITATION_BOOK' },
            { id: 'socialFeed', amountMinor: 4000, planCode: 'WEDDING_ALL_100' },
        ]);
        const photos = { code: 'PHOTOS', grantsModuleKey: 'gallery', priceAmountMinor: 5000, priceCurrency: 'EUR' };
        expect(upgradeExtras(plan('WEDDING_INVITATION').moduleKeys, [offer('WEDDING_ALL_100', 4000)], COMBINATION_PLANS, [photos])[0]).toMatchObject({
            id: 'qr',
            planCode: 'WEDDING_ALL_100',
        });
    });

    it('leaves out a plan it knows nothing about, and an event without the invitation', () => {
        expect(upgradeExtras(plan('WEDDING_INVITATION').moduleKeys, [offer('GONE', 1000)], COMBINATION_PLANS)).toEqual([]);
        expect(upgradeExtras(plan('WEDDING_QR').moduleKeys, [offer('WEDDING_ALL_100', 1000)], COMBINATION_PLANS)).toEqual([]);
    });
});

const block = (module: string, visible = true) => ({ id: module, type: 'feedModule', name: 'feedModule', visible, data: { module } });
const page = (...sections: object[]) => ({ sections }) as unknown as InvitationDocument;

describe('pickedExtras', () => {
    it('is what was picked and what the page shows, never a hidden section', () => {
        expect(pickedExtras(page(block('wishbook'), block('schedule')), ['socialFeed'])).toEqual(['wishbook', 'socialFeed']);
        expect(pickedExtras(page(block('gallery'), block('wishbook', false)), [])).toEqual(['qr']);
    });
});

describe('pricedExtraItems', () => {
    const items = (picked: PricedExtraId[], document: InvitationDocument) => pricedExtraItems(invitationExtras(COMBINATION_PLANS, picked)!, document);

    it('shows a price until something brings it', () => {
        expect(items([], page())).toEqual([
            { id: 'qr', amountMinor: 4400, currency: 'EUR', checked: false, isLocked: false },
            { id: 'wishbook', amountMinor: 3400, currency: 'EUR', checked: false, isLocked: false },
            { id: 'socialFeed', amountMinor: 6400, currency: 'EUR', checked: false, isLocked: false },
        ]);
    });

    it('leaves the guest book to be added once Social Feed brings it', () => {
        expect(items(['socialFeed'], page()).map(({ id, amountMinor, checked, isLocked }) => [id, amountMinor, checked, isLocked])).toEqual([
            ['qr', null, true, true],
            ['wishbook', null, false, false],
            ['socialFeed', 6400, true, false],
        ]);
        expect(items(['wishbook', 'socialFeed'], page(block('wishbook')))[1]).toMatchObject({ amountMinor: null, checked: true });
    });
});

describe('tableExtras', () => {
    const sold = priceTablePlans(COMBINATION_PLANS)!;
    const own = (...asked: PricedExtraId[]) => {
        const { extras, total } = tableExtras(sold, asked);
        return { tags: extras.map(({ id, state, amountMinor, from }) => [id, state, amountMinor, from]), total };
    };

    it('gives each its own price, and no total for the invitation alone', () => {
        expect(own()).toEqual({
            tags: [
                ['qr', 'offered', 5900, false],
                ['wishbook', 'offered', 4900, false],
                ['socialFeed', 'offered', 8900, true],
            ],
            total: null,
        });
    });

    it('adds up what is picked with the invitation', () => {
        expect(own('qr').total).toEqual({ discountMinor: 1500, totalMinor: 11900, currency: 'EUR', from: false });
        expect(own('qr', 'wishbook').total).toMatchObject({ discountMinor: 5400, totalMinor: 12900 });
    });

    it('has the lowest price for Social Feed: how many guests is asked at Publish', () => {
        expect(own('qr', 'socialFeed')).toEqual({
            tags: [
                ['qr', 'included', 5900, false],
                ['wishbook', 'included', 4900, false],
                ['socialFeed', 'picked', 8900, true],
            ],
            total: { discountMinor: 2500, totalMinor: 13900, currency: 'EUR', from: true },
        });
    });

    it('leaves out what the event type does not sell, also when the design has it', () => {
        const noFeed = priceTablePlans(COMBINATION_PLANS.filter(({ product }) => product !== 'FEED' && product !== 'ALL'))!;
        expect(tableExtras(noFeed, ['socialFeed'])).toMatchObject({ extras: [{ id: 'qr' }, { id: 'wishbook' }], total: null });
    });
});
