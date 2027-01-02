import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { EVENT_TYPES } from '@/components/admin/__fixtures__/plansSection';
import { usePlansSection } from '@/hooks/usePlansSection';

const plans = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock('@refinedev/core', () => ({ useList: () => ({ result: plans, query: { dataUpdatedAt: 0, isLoading: false, error: null } }) }));
vi.mock('@/hooks/useAdmin', () => ({
    useAdminPaidServices: () => ({ data: [] }),
    useAdminPlatformEventTypes: () => ({ data: EVENT_TYPES }),
    useAdminPlatformModules: () => ({ data: [] }),
}));
vi.mock('@/hooks/useAdminReorder', () => ({ usePlanTierMove: () => ({ arrange: (list: unknown[]) => list }) }));

describe('usePlansSection', () => {
    afterEach(cleanup);

    it("counts an event type's old plans, not the ones its prices made", () => {
        plans.data = [
            eventPlanFixture({ id: 'basic', code: 'BASIC', eventTypeKey: 'WEDDING' }),
            eventPlanFixture({ id: 'qr', code: 'WEDDING_QR', eventTypeKey: 'WEDDING', product: 'QR' }),
            eventPlanFixture({ id: 'qr2', code: 'BAPTISM_QR', eventTypeKey: 'BAPTISM', product: 'QR' }),
        ];
        const { result } = renderHook(usePlansSection);
        const counts = Object.fromEntries(result.current.railEventTypes.map(({ type, liveCount }) => [type.eventTypeKey, liveCount]));
        expect(counts).toMatchObject({ WEDDING: 1, BAPTISM: 0 });
    });
});
