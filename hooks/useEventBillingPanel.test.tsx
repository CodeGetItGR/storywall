import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useEventBillingPanel } from '@/hooks/useEventBillingPanel';
import type { EventBillingResponseDto, PriceBreakdown, UpgradeOptionResponseDto } from '@/lib/api/types';

const mocks = vi.hoisted(() => ({
    useAppConfig: vi.fn(),
    useEventBilling: vi.fn(),
    useUpgradeOptions: vi.fn(),
    useEventUsage: vi.fn(),
    useEventModules: vi.fn(),
    useEventSupportedModules: vi.fn(),
}));

vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: mocks.useAppConfig }));
vi.mock('@/hooks/useBilling', () => ({
    useEventBilling: mocks.useEventBilling,
    useUpgradeOptions: mocks.useUpgradeOptions,
}));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: mocks.useEventUsage }));
vi.mock('@/hooks/useEventModules', () => ({ useEventModules: mocks.useEventModules }));
vi.mock('@/hooks/useEventTypeModules', () => ({ useEventSupportedModules: mocks.useEventSupportedModules }));

const billingData: EventBillingResponseDto = {
    eventStatus: 'ACTIVE',
    planTierCode: 'WEDDING_SIGNATURE',
    planTierName: 'SIGNATURE',
    coverageOptionId: 'opt-12',
    coverageMonths: 12,
    orders: [],
    addons: [],
    discount: null,
    storageTrimDueAt: null,
};

const upgradeOption: UpgradeOptionResponseDto = {
    planTierCode: 'WEDDING_PREMIUM',
    planTierName: 'PREMIUM',
    currency: 'EUR',
    options: [
        {
            coverageOptionId: 'premium-12',
            months: 12,
            monthsAdded: 0,
            gapAmountMinor: 10_000,
            payableAmountMinor: 8_000,
            breakdown: {} as PriceBreakdown,
        },
    ],
    discountPercent: null,
    discountLabel: null,
    requirements: { takesGuests: true, needsSchedule: true, needsVenue: true },
};

function queryResult<T>(data: T, overrides: Record<string, unknown> = {}) {
    return {
        data,
        error: null,
        isLoading: false,
        refetch: vi.fn(),
        ...overrides,
    };
}

describe('useEventBillingPanel', () => {
    beforeEach(() => {
        mocks.useAppConfig.mockReturnValue(queryResult({ planTiers: [], paidServices: [] }));
        mocks.useEventBilling.mockReturnValue(queryResult(billingData));
        mocks.useUpgradeOptions.mockReturnValue(queryResult([upgradeOption]));
        mocks.useEventUsage.mockReturnValue(queryResult(undefined));
        mocks.useEventModules.mockReturnValue(queryResult([]));
        mocks.useEventSupportedModules.mockReturnValue({ data: new Set(['posts', 'rsvp']), isLoading: false, isError: false });
    });

    it('uses the server-provided eligible target even when the global catalog cannot resolve it', () => {
        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

        expect(result.current.currentPlan).toBeNull();
        expect(result.current.upgradeTargets).toEqual([{ entry: upgradeOption, plan: null }]);
        expect(result.current.hasError).toBe(false);
    });

    it('offers every upgrade target the server returns, not only the next tier', () => {
        const topOption: UpgradeOptionResponseDto = {
            ...upgradeOption,
            planTierCode: 'WEDDING_ELITE',
            planTierName: 'ELITE',
            options: [
                {
                    coverageOptionId: 'elite-12',
                    months: 12,
                    monthsAdded: 0,
                    gapAmountMinor: 20_000,
                    payableAmountMinor: 20_000,
                    breakdown: {} as PriceBreakdown,
                },
            ],
        };
        mocks.useUpgradeOptions.mockReturnValue(queryResult([upgradeOption, topOption]));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

        expect(result.current.upgradeTargets.map((target) => target.entry.planTierCode)).toEqual(['WEDDING_PREMIUM', 'WEDDING_ELITE']);
    });

    it('keeps billing usable when usage fails, with no limits to show', () => {
        mocks.useEventUsage.mockReturnValue(queryResult(undefined, { error: new Error('failed') }));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

        expect(result.current.usage).toBeNull();
        expect(result.current.hasError).toBe(false);
    });

    it('keeps the billing screen loading until upgrade eligibility is known', () => {
        mocks.useUpgradeOptions.mockReturnValue(queryResult<UpgradeOptionResponseDto[] | undefined>(undefined, { isLoading: true }));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

        expect(result.current.isLoading).toBe(true);
    });

    it('surfaces an upgrade-options failure through the billing error state', () => {
        mocks.useUpgradeOptions.mockReturnValue(queryResult<UpgradeOptionResponseDto[] | undefined>(undefined, { error: new Error('failed') }));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

        expect(result.current.hasError).toBe(true);
    });

    it('never requests upgrade options or offers add-ons for a deleted event', () => {
        mocks.useAppConfig.mockReturnValue(queryResult({ planTiers: [], paidServices: [{ id: 'svc-1', planTierIds: [] }] }));
        mocks.useUpgradeOptions.mockReturnValue(queryResult<UpgradeOptionResponseDto[] | undefined>(undefined));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { isDeleted: true, canPurchase: true }));

        expect(mocks.useUpgradeOptions).toHaveBeenCalledWith('event-1', false);
        expect(mocks.useEventUsage).toHaveBeenCalledWith(null);
        expect(mocks.useEventSupportedModules).toHaveBeenCalledWith(null);
        expect(result.current.upgradeTargets).toEqual([]);
        expect(result.current.paidAddonOffers).toEqual([]);
    });

    it('never requests upgrade options for a co-host', () => {
        mocks.useUpgradeOptions.mockReturnValue(queryResult<UpgradeOptionResponseDto[] | undefined>(undefined));

        const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: false }));

        expect(mocks.useUpgradeOptions).toHaveBeenCalledWith('event-1', false);
        expect(result.current.upgradeTargets).toEqual([]);
        expect(result.current.hasError).toBe(false);
        expect(result.current.derived?.canManageAddons).toBe(false);
    });
    describe('feature add-ons (KAN-82)', () => {
        const plan = {
            id: 'plan-sig',
            code: 'WEDDING_SIGNATURE',
            scope: 'EVENT',
            isPublic: true,
            isAssignable: true,
            sortOrder: 1,
            moduleKeys: ['posts'],
        };
        const rsvpUnlock = {
            id: 'svc-rsvp',
            code: 'RSVP',
            kind: 'MODULE_UNLOCK',
            isPublic: true,
            isAssignable: true,
            grantsModuleKey: 'rsvp',
            planTierIds: [],
            sortOrder: 0,
        };
        const config = { planTiers: [plan], paidServices: [rsvpUnlock], modules: [{ moduleKey: 'rsvp', isEnabled: true, sortOrder: 0 }] };

        it('lets a draft manage add-ons when its plan sells a feature', () => {
            mocks.useAppConfig.mockReturnValue(queryResult(config));
            mocks.useEventBilling.mockReturnValue(queryResult({ ...billingData, eventStatus: 'DRAFT' }));
            mocks.useEventModules.mockReturnValue(queryResult([{ moduleKey: 'rsvp', isEnabled: false }]));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.derived).toMatchObject({ canManageAddons: true, hasFeatureAddons: true });
        });

        it('offers nothing once the event already has the feature', () => {
            mocks.useAppConfig.mockReturnValue(queryResult(config));
            mocks.useEventModules.mockReturnValue(queryResult([{ moduleKey: 'rsvp', isEnabled: true }]));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.derived?.hasFeatureAddons).toBe(false);
        });

        it("offers no feature the event's type doesn't support, even with a module row left from before (KAN-247)", () => {
            mocks.useAppConfig.mockReturnValue(queryResult(config));
            mocks.useEventModules.mockReturnValue(queryResult([{ moduleKey: 'rsvp', isEnabled: false }]));
            mocks.useEventSupportedModules.mockReturnValue({ data: new Set(['posts']), isLoading: false, isError: false });

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.derived).toMatchObject({ canManageAddons: false, hasFeatureAddons: false });
        });

        it("offers no feature before the event's type says what it supports", () => {
            mocks.useAppConfig.mockReturnValue(queryResult(config));
            mocks.useEventModules.mockReturnValue(queryResult([{ moduleKey: 'rsvp', isEnabled: false }]));
            mocks.useEventSupportedModules.mockReturnValue({ data: undefined, isLoading: true, isError: false });

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.derived?.hasFeatureAddons).toBe(false);
        });

        it('keeps a draft without features away from the Add-ons page', () => {
            mocks.useEventBilling.mockReturnValue(queryResult({ ...billingData, eventStatus: 'DRAFT' }));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.derived).toMatchObject({ canManageAddons: false, hasFeatureAddons: false });
        });
    });

    describe('storage packs (KAN-248)', () => {
        const storagePack = { id: 'svc-5gb', code: 'STORAGE_5GB', kind: 'STORAGE_PACK', planTierIds: [] };
        const planWith = (storageBytes: number | null) => ({
            id: 'plan-sig',
            code: 'WEDDING_SIGNATURE',
            scope: 'EVENT',
            isPublic: true,
            isAssignable: true,
            sortOrder: 1,
            moduleKeys: ['posts'],
            storageBytes,
        });

        it('lets a live event manage add-ons when its plan sells storage', () => {
            mocks.useAppConfig.mockReturnValue(queryResult({ planTiers: [planWith(5_000_000_000)], paidServices: [storagePack], modules: [] }));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.paidAddonOffers.map((service) => service.code)).toEqual(['STORAGE_5GB']);
            expect(result.current.derived?.canManageAddons).toBe(true);
        });

        it('sells no storage to a plan with unlimited storage', () => {
            mocks.useAppConfig.mockReturnValue(queryResult({ planTiers: [planWith(null)], paidServices: [storagePack], modules: [] }));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.paidAddonOffers).toEqual([]);
            expect(result.current.derived?.canManageAddons).toBe(false);
        });
    });
});
