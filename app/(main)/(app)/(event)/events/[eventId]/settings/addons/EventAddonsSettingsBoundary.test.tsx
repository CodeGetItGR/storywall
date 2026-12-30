import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import EventAddonsSettingsBoundary from './EventAddonsSettingsBoundary';

const mocks = vi.hoisted(() => ({
    billing: {} as Record<string, unknown>,
    planTiers: [] as unknown[],
    featureAddons: vi.fn((_args: { plan: unknown }) => ({ isOffered: false, isLoading: false, modulesFailed: false })),
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        isLoading: false,
        error: null,
        refetch: vi.fn(),
        data: { planTiers: mocks.planTiers, paidServices: [{ code: 'STORAGE_5GB', kind: 'STORAGE_PACK', planTierIds: ['plan-hidden'] }] },
    }),
}));
vi.mock('@/hooks/useBilling', () => ({ useEventBilling: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: mocks.billing }) }));
vi.mock('@/hooks/useFeatureAddons', () => ({ useFeatureAddons: mocks.featureAddons }));
vi.mock('@/hooks/usePurchaseBlock', () => ({ usePurchaseBlock: () => null }));
vi.mock('@/providers/EventProvider', () => ({ useRouteEventId: () => 'e1' }));
vi.mock('@/components/plan/AddonsSettingsSkeleton', () => ({ AddonsSettingsSkeleton: () => null }));
vi.mock('@/components/plan/FeatureAddonsSection', () => ({ FeatureAddonsSection: () => null }));
vi.mock('@/components/plan/StoragePackPurchase', () => ({
    StoragePackPurchase: ({ services }: { services: { code: string }[] }) => <p>{services.map((service) => service.code).join(',')}</p>,
}));
vi.mock('@/components/ui/BackButton', () => ({ BackButton: () => null }));

const hidden = { id: 'plan-hidden', code: 'HIDDEN', scope: 'EVENT', moduleKeys: ['posts'] };

describe('EventAddonsSettingsBoundary', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
        mocks.planTiers = [];
    });

    it("sells a paid event its plan's add-ons after the plan left the public list", () => {
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [], plan: hidden };
        render(<EventAddonsSettingsBoundary />);

        expect(screen.getByText('STORAGE_5GB')).toBeInTheDocument();
        expect(mocks.featureAddons).toHaveBeenCalledWith(expect.objectContaining({ plan: hidden }));
    });

    it('finds the plan by code while the backend sends none', () => {
        mocks.planTiers = [hidden];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [] };
        render(<EventAddonsSettingsBoundary />);

        expect(screen.getByText('STORAGE_5GB')).toBeInTheDocument();
    });
});
