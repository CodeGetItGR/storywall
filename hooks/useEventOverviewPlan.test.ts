import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useEventOverviewPlan } from '@/hooks/useEventOverviewPlan';
import type { EventUsageResponseDto, PlanTierResponseDto } from '@/lib/api/types';

const billing = vi.hoisted(() => ({ addons: [] as { code: string }[], plan: undefined as unknown }));
vi.mock('@/hooks/useBilling', () => ({
    useEventBilling: () => ({ data: { coverageOptionId: 'o1', addons: billing.addons, plan: billing.plan }, isLoading: false }),
}));

const plans = [
    {
        id: 'p1',
        code: 'START',
        scope: 'EVENT',
        isAssignable: true,
        isPublic: true,
        moduleKeys: [],
        priceCurrency: 'EUR',
        discountPercent: null,
        campaignDiscountPercent: 20,
        campaignDiscountStartsAt: '2026-11-03T10:00:30Z',
        campaignDiscountEndsAt: '2026-11-03T11:00:00Z',
        initialOptions: [{ id: 'o1', kind: 'INITIAL', months: 3, priceAmountMinor: 10_000, promoPriceAmountMinor: null, sortOrder: 0, active: true }],
        extensionOptions: [],
    },
] as unknown as PlanTierResponseDto[];

describe('useEventOverviewPlan', () => {
    afterEach(() => {
        vi.useRealTimers();
        billing.addons = [];
        billing.plan = undefined;
    });

    // The invitation, sold on its own on a plan with the feed.
    const invitation = {
        id: 's1',
        code: 'SMD',
        kind: 'MODULE_UNLOCK',
        isPublic: true,
        isAssignable: true,
        grantsModuleKey: 'save_my_date',
        planTierIds: [],
        priceAmountMinor: 2_900,
        sortOrder: 0,
    };
    const overviewOf = (moduleKeys: string[], paidServices: unknown[] = [invitation]) =>
        renderHook(() =>
            useEventOverviewPlan({
                eventId: 'e1',
                eventStatus: 'DRAFT',
                eventUsage: { planTier: 'START' } as EventUsageResponseDto,
                planTiers: [{ ...plans[0], campaignDiscountPercent: null, moduleKeys }] as unknown as PlanTierResponseDto[],
                paidServices: paidServices as never,
                modules: [{ id: 'm1', moduleKey: 'save_my_date', isEnabled: true, sortOrder: 0 }] as never,
                eventModules: [],
            }),
        ).result.current;

    it('says whether the draft can still add something to its plan', () => {
        expect(overviewOf(['posts']).sellsAddons).toBe(true);
        expect(overviewOf(['posts'], []).sellsAddons).toBe(false);
        expect(overviewOf(['wishbook']).sellsAddons).toBe(false);
        expect(overviewOf(['posts', 'save_my_date']).sellsAddons).toBe(false);
    });

    it('charges the picked invitation, until its plan includes it', () => {
        billing.addons = [{ code: 'SMD' }];
        const sold = overviewOf(['posts']);
        expect(sold.activationTotal).toBe(12_900);
        expect(sold.selectedAddons).toHaveLength(1);
        const included = overviewOf(['posts', 'save_my_date']);
        expect(included.activationTotal).toBe(10_000);
        expect(included.selectedAddons).toEqual([]);
    });

    it('does not offer the gift account because of some other add-on', () => {
        billing.addons = [{ code: 'SMD' }];
        expect(overviewOf(['posts']).wishlistAvailable).toBe(false);
        billing.addons = [{ code: 'WISHLIST' }];
        expect(overviewOf(['posts'], [{ ...invitation, code: 'WISHLIST', grantsModuleKey: 'wishlist' }]).wishlistAvailable).toBe(true);
    });

    it('works out the draft total again when a campaign starts and ends', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-03T10:00:00Z'));
        const eventUsage = { planTier: 'START' } as EventUsageResponseDto;
        const { result } = renderHook(() =>
            useEventOverviewPlan({
                eventId: 'e1',
                eventStatus: 'DRAFT',
                eventUsage,
                planTiers: plans,
                paidServices: [],
                modules: [],
                eventModules: [],
            }),
        );
        expect(result.current.activationTotal).toBe(10_000);

        act(() => {
            vi.advanceTimersByTime(30_000);
        });
        expect(result.current.activationTotal).toBe(8_000);

        act(() => {
            vi.advanceTimersByTime(60 * 60 * 1000);
        });
        expect(result.current.activationTotal).toBe(10_000);
    });

    // A hidden or archived plan isn't in the public list, and its unpaid events can still be paid for.
    describe('a draft whose plan left the public list', () => {
        const draftOverview = (planTiers: PlanTierResponseDto[]) => {
            const eventUsage = { planTier: 'START' } as EventUsageResponseDto;
            return renderHook(() =>
                useEventOverviewPlan({ eventId: 'e1', eventStatus: 'DRAFT', eventUsage, planTiers, paidServices: [], modules: [], eventModules: [] }),
            ).result;
        };

        it('takes the plan, its length and its price from billing', () => {
            const hidden = { ...plans[0], name: 'Start', isPublic: false, campaignDiscountPercent: null };
            billing.plan = hidden;
            const result = draftOverview([]);
            expect(result.current.currentPlan).toBe(hidden);
            expect(result.current.currentOption?.id).toBe('o1');
            expect(result.current.durationUnavailable).toBe(false);
            expect(result.current.activationTotal).toBe(10_000);
        });

        it('says the length is gone when it was retired', () => {
            billing.plan = { ...plans[0], isPublic: false, initialOptions: [] };
            const result = draftOverview([]);
            expect(result.current.durationUnavailable).toBe(true);
            expect(result.current.activationTotal).toBeNull();
        });

        it('works its price out again when a campaign starts', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-11-03T10:00:00Z'));
            billing.plan = { ...plans[0], isPublic: false };
            const result = draftOverview([]);
            expect(result.current.activationTotal).toBe(10_000);

            act(() => {
                vi.advanceTimersByTime(30_000);
            });
            expect(result.current.activationTotal).toBe(8_000);
        });

        it('has no plan while the backend sends none', () => {
            expect(draftOverview([]).current.currentPlan).toBeUndefined();
        });
    });
});
