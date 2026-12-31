import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COMBINATION_PLANS, eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { AppConfigResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { invitationAddonPrices } from '@/lib/site/invitationAddons';

const MODULES = ['save_my_date', 'gallery', 'wishbook', 'posts'];
const NONE = { qr: null, wishbook: null };

function config(planTiers: PlanTierResponseDto[], modules = MODULES, types: EventTypeConvention[] = ['WEDDING', 'BAPTISM']): AppConfigResponseDto {
    return {
        planTiers,
        eventTypes: types.map((eventTypeKey) => ({ eventTypeKey, isEnabled: true })),
        modules: modules.map((moduleKey) => ({ moduleKey, isEnabled: true })),
    } as unknown as AppConfigResponseDto;
}

const plan = (product: string, price: number, overrides: Partial<PlanTierResponseDto> = {}) =>
    eventPlan(`${overrides.eventTypeKey ?? 'WEDDING'}_${product}`, ['save_my_date', 'gallery', 'wishbook'], {
        product,
        initialOptions: eventPlanOptions(product, [[12, price]]),
        ...overrides,
    });
const BAPTISM = { eventTypeKey: 'BAPTISM' } as const;

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-31T10:00:00Z') }));
afterEach(() => vi.useRealTimers());

describe('invitationAddonPrices', () => {
    it('is what a combination costs over the invitation alone', () => {
        const prices = invitationAddonPrices(config(COMBINATION_PLANS), 'el');
        expect(prices.qr).toMatchObject({ label: '44€', from: false });
        expect(prices.wishbook).toMatchObject({ label: '34€', from: false });
    });

    it('has none while no combination is on sale', () => {
        expect(invitationAddonPrices(config(TABLE_PLANS), 'en')).toEqual(NONE);
        expect(invitationAddonPrices(null, 'en')).toEqual(NONE);
    });

    it('compares inside one event type, and says "from" when the types differ', () => {
        const plans = [
            plan('INVITATION', 7500),
            plan('INVITATION_QR', 11900),
            plan('INVITATION', 5000, BAPTISM),
            plan('INVITATION_QR', 8000, BAPTISM),
        ];
        expect(invitationAddonPrices(config(plans), 'en').qr).toMatchObject({ label: '€30', from: true });
        // The baptism's invitation is not what a wedding's combination is compared with.
        const apart = [plan('INVITATION', 5000, BAPTISM), plan('INVITATION_QR', 11900)];
        expect(invitationAddonPrices(config(apart), 'en')).toEqual(NONE);
    });

    it('counts the sales that run on either', () => {
        const plans = [plan('INVITATION', 8000, { discountPercent: 50 }), plan('INVITATION_BOOK', 10000, { discountPercent: 10 })];
        expect(invitationAddonPrices(config(plans), 'en').wishbook).toMatchObject({ label: '€50' });
    });

    it.each([
        ['hidden', { isPublic: false }],
        ['off sale', { isAssignable: false }],
        ['sold for another length only', { initialOptions: eventPlanOptions('X', [[3, 9000]]) }],
        ['in another currency', { priceCurrency: 'USD' }],
        ['no dearer than the invitation', { initialOptions: eventPlanOptions('X', [[12, 7500]]) }],
    ])('leaves out a combination that is %s', (_, overrides) => {
        const plans = [plan('INVITATION', 7500), plan('INVITATION_QR', 11900, overrides)];
        expect(invitationAddonPrices(config(plans), 'en')).toEqual(NONE);
    });

    it('promises nothing that is switched off, a feature or an event type', () => {
        expect(invitationAddonPrices(config(COMBINATION_PLANS, ['save_my_date', 'wishbook']), 'en')).toMatchObject({
            qr: null,
            wishbook: { label: '€34' },
        });
        expect(invitationAddonPrices(config(COMBINATION_PLANS, MODULES, ['BAPTISM']), 'en')).toEqual(NONE);
    });
});
