import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePaidEventExtras } from '@/hooks/usePaidEventExtras';
import { usePricedExtras } from '@/hooks/usePricedExtras';
import { COMBINATION_PLANS, eventPlan } from '@/lib/__fixtures__/eventPlans';
import type { EventDetailResponseDto, EventModuleResponseDto } from '@/lib/api/types';
import { routes } from '@/lib/routes';

const book = {
    code: 'BOOK',
    kind: 'MODULE_UNLOCK',
    isAssignable: true,
    isPublic: true,
    grantsModuleKey: 'wishbook',
    planTierIds: [],
    sortOrder: 0,
    priceAmountMinor: 1900,
    priceCurrency: 'EUR',
};
const mocks = vi.hoisted(() => ({ isPrimary: true, plan: null as unknown, services: [] as unknown[], options: undefined as unknown, asked: [] as boolean[] }));

vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/usePlanName', () => ({ usePlanNameCopy: () => ({ product: (product: string) => product }) }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => mocks.isPrimary }));
vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        data: { planTiers: COMBINATION_PLANS, paidServices: mocks.services, modules: [{ moduleKey: 'wishbook', isEnabled: true, sortOrder: 0 }] },
    }),
}));
vi.mock('@/hooks/useBilling', () => ({
    useEventBilling: (_: string, enabled: boolean) => ({ data: enabled ? { eventStatus: 'ACTIVE', addons: [], plan: mocks.plan } : undefined }),
    useUpgradeOptions: (_: string, enabled: boolean) => {
        mocks.asked.push(enabled);
        return { data: enabled ? mocks.options : undefined };
    },
}));

const offer = (code: string, payableAmountMinor: number) => ({
    planTierCode: code,
    currency: 'EUR',
    options: [{ coverageOptionId: `${code}-12`, months: 12, payableAmountMinor }],
});
const page = { sections: [] } as never;

function offered(event: Partial<EventDetailResponseDto> = {}) {
    const paid = { id: 'e-1', status: 'ACTIVE', modules: [], ...event } as EventDetailResponseDto;
    const { result } = renderHook(() => usePricedExtras(usePaidEventExtras(paid, true), page, vi.fn()));
    return result.current.items.map(({ id, tag, href }) => [id, tag, href]);
}

describe('usePaidEventExtras', () => {
    beforeEach(() => {
        mocks.isPrimary = true;
        mocks.plan = COMBINATION_PLANS.find((plan) => plan.product === 'INVITATION');
        mocks.services = [];
        mocks.options = [offer('WEDDING_INVITATION_BOOK', 3400), offer('WEDDING_ALL_100', 6400)];
        mocks.asked = [];
    });

    const upgrade = (code: string) => routes.events.checkoutReview('e-1', 'upgrade', { code, option: `${code}-12` });

    it('opens the payment of the bigger plan, at what it costs now', () => {
        expect(offered()).toEqual([
            ['wishbook', '+34€', upgrade('WEDDING_INVITATION_BOOK')],
            ['socialFeed', '+64€', upgrade('WEDDING_ALL_100')],
        ]);
    });

    it('opens the add-on where that is cheaper', () => {
        mocks.services = [book];
        expect(offered()[0]).toEqual(['wishbook', '+19€', routes.events.settingsAddons('e-1', { add: 'BOOK' })]);
    });

    it('leaves out a tool the event has, however it got it', () => {
        const modules = [{ moduleKey: 'wishbook', isAvailable: true } as EventModuleResponseDto];
        expect(offered({ modules }).map(([id]) => id)).toEqual(['socialFeed']);
    });

    it('offers nothing on a plan with Social Feed: its add-ons stay as they were', () => {
        mocks.plan = eventPlan('START', ['save_my_date', 'posts', 'gallery']);
        mocks.services = [book];
        expect(offered()).toEqual([]);
    });

    it('asks for no prices for a co-host or an unpaid event', () => {
        mocks.isPrimary = false;
        expect(offered()).toEqual([]);
        mocks.isPrimary = true;
        expect(offered({ status: 'DRAFT' })).toEqual([]);
        expect(mocks.asked).not.toContain(true);
    });
});
