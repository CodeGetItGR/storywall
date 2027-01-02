import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlan, eventPlanOptions } from '@/lib/__fixtures__/eventPlans';
import type { AppConfigResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { trialPlan } from '@/lib/createEventTrial';
import { trialPlans } from '@/lib/invitationTrial/plans';
import { getOptionPriceDetails } from '@/lib/planTiers';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';
import { canTryDesign, tryDesigns, tryPrices } from '@/lib/site/tryDesign';

const INVITATION = ['save_my_date', 'schedule', 'rsvp'];
const ALL = [...INVITATION, 'posts', 'gallery', 'wishbook'];
const TYPES: EventTypeConvention[] = ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY'];

function plan(
    eventTypeKey: EventTypeConvention,
    product: string,
    price: number,
    moduleKeys = INVITATION,
    overrides: Partial<PlanTierResponseDto> = {},
) {
    const code = `${eventTypeKey}_${product}`;
    return eventPlan(code, moduleKeys, {
        eventTypeKey,
        product,
        // The shorter one costs less, and is not the price the page shows.
        initialOptions: eventPlanOptions(code, [
            [3, price - 2000],
            [12, price],
        ]),
        ...overrides,
    });
}

function config(planTiers: PlanTierResponseDto[], { modules = ALL, types = TYPES } = {}): AppConfigResponseDto {
    return {
        planTiers,
        eventTypes: types.map((eventTypeKey) => ({ eventTypeKey, isEnabled: true })),
        modules: modules.map((moduleKey) => ({ moduleKey, isEnabled: true })),
    } as unknown as AppConfigResponseDto;
}

const PLANS = [
    plan('WEDDING', 'INVITATION', 7500),
    plan('WEDDING', 'INVITATION_QR', 11900, [...INVITATION, 'gallery']),
    plan('WEDDING', 'ALL', 13900, ALL),
    plan('BAPTISM', 'INVITATION', 6900),
    plan('GENDER_REVEAL', 'ALL', 9900, ALL, { discountPercent: 50 }),
];

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-31T10:00:00Z') }));
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
});

describe('tryPrices', () => {
    it('is each event type\'s own lowest price for 12 months, "from" only with more than one', () => {
        expect(tryPrices(config(PLANS), 'el')).toEqual({
            WEDDING: { amountMinor: 7500, currency: 'EUR', label: '75€', from: true },
            BAPTISM: { amountMinor: 6900, currency: 'EUR', label: '69€', from: false },
            GENDER_REVEAL: { amountMinor: 4950, currency: 'EUR', label: '49,50€', from: false },
        });
    });

    // The plan Publish opens on when nothing extra is ticked: the cheapest at 12 months that has the invitation.
    it.each(['WEDDING', 'BAPTISM', 'GENDER_REVEAL'] as const)('is what the cheapest invitation plan of a %s charges for 12 months', (type) => {
        const opened = trialPlan(trialPlans(PLANS.filter((entry) => entry.eventTypeKey === type)), INVITATION)!;
        const option = opened.initialOptions.find(({ months }) => months === 12)!;
        expect(tryPrices(config(PLANS), 'en')[type]?.amountMinor).toBe(getOptionPriceDetails(opened, option)!.amountMinor);
    });

    it('leaves out a plan without room for the reception, as Publish does', () => {
        const cramped = plan('WEDDING', 'INVITATION', 1000, INVITATION, { moduleConfigs: { schedule: { maxSections: 1 } } });
        expect(tryPrices(config([cramped, ...PLANS]), 'en').WEDDING?.amountMinor).toBe(7500);
        expect(canTryDesign('WEDDING', config([cramped]))).toBe(false);
    });

    it('counts only plans with the invitation, the schedule and RSVP', () => {
        const lacking = INVITATION.map((missing) =>
            plan(
                'WEDDING',
                'INVITATION',
                1000,
                INVITATION.filter((key) => key !== missing),
            ),
        );
        expect(tryPrices(config(lacking), 'en')).toEqual({});
        expect(tryPrices(config(PLANS, { modules: ['save_my_date', 'schedule'] }), 'en')).toEqual({});
    });

    it('is empty without the config', () => {
        expect(tryPrices(null, 'en')).toEqual({});
    });
});

describe('canTryDesign', () => {
    it('needs a plan with the invitation on sale for that event type', () => {
        const current = config(PLANS, { types: ['WEDDING', 'BIRTHDAY', 'GENDER_REVEAL'] });
        expect(canTryDesign('WEDDING', current)).toBe(true);
        expect(canTryDesign('BIRTHDAY', current)).toBe(false);
        // On sale, but its event type is off.
        expect(canTryDesign('BAPTISM', current)).toBe(false);
    });

    it('is open while the plans are not known', () => {
        expect(canTryDesign('BIRTHDAY', null)).toBe(true);
    });

    it.each(['PRIVATE_PARTY', 'SOCIAL_EVENT', 'REUNION'] as const)('is open for a %s, as for any other type', (type) => {
        expect(canTryDesign(type, config([plan(type, 'INVITATION', 7500)], { types: [type] }))).toBe(true);
        expect(canTryDesign(type, config([], { types: [type] }))).toBe(false);
    });

    it('is closed while the page it opens is hidden', () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
        expect(canTryDesign('WEDDING', config(PLANS))).toBe(false);
        expect(tryDesigns(config(PLANS), 'el')).toEqual({});
    });
});

describe('tryDesigns', () => {
    it('gives the event types with a button, each with its price', () => {
        const designs = tryDesigns(config([...PLANS, plan('PRIVATE_PARTY', 'INVITATION', 5000)]), 'en');
        expect(Object.keys(designs)).toEqual(['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY']);
        expect(designs.BAPTISM).toMatchObject({ label: '€69', from: false });
    });

    it('keeps the buttons without a price while the server gave none', () => {
        const designs = tryDesigns(null, 'en');
        expect(designs).toMatchObject({ WEDDING: null, GRADUATION: null });
        expect(Object.keys(designs)).toEqual([...SHOWCASE_EVENT_TYPES]);
    });
});
