import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedModuleTiles } from '@/hooks/useFeedModuleTiles';
import { defaultFeedLayout } from '@/lib/feedLayout';

const mocks = vi.hoisted(() => ({
    planTiers: [] as unknown[],
    billing: {} as Record<string, unknown>,
    // The wishbook, sold as an add-on on this one plan.
    wishbook: {
        id: 'svc-WISHBOOK',
        code: 'WISHBOOK',
        kind: 'MODULE_UNLOCK',
        isAssignable: true,
        isPublic: true,
        grantsModuleKey: 'wishbook',
        planTierIds: ['plan-hidden'],
        sortOrder: 0,
    },
}));

vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        data: { planTiers: mocks.planTiers, paidServices: [mocks.wishbook], modules: [{ moduleKey: 'wishbook', isEnabled: true, sortOrder: 0 }] },
    }),
}));
vi.mock('@/hooks/useBilling', () => ({ useEventBilling: () => ({ data: mocks.billing }) }));

const hidden = { id: 'plan-hidden', code: 'HIDDEN', scope: 'EVENT', moduleKeys: ['posts'] };
const buysWishbook = [{ module: 'wishbook', action: 'buy', addonCode: 'WISHBOOK' }];

function tiles() {
    return renderHook(() => useFeedModuleTiles(defaultFeedLayout(), { id: 'e1', modules: [] }, true)).result.current;
}

describe('useFeedModuleTiles', () => {
    it("sells the add-ons of the event's plan after the plan left the public list", () => {
        mocks.planTiers = [];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [], plan: hidden };
        expect(tiles()).toEqual(buysWishbook);
    });

    it('finds the plan by code while the backend sends none', () => {
        mocks.planTiers = [hidden];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [] };
        expect(tiles()).toEqual(buysWishbook);
    });
});
