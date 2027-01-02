import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useInvitationsQrScreen } from '@/hooks/useInvitationsQrScreen';
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';
import { eventPlan } from '@/lib/__fixtures__/eventPlans';

const mocks = vi.hoisted(() => ({
    event: null as Record<string, unknown> | null,
    usage: { planTier: 'P', memberLimit: 50, memberCount: 1 } as Record<string, unknown>,
    plans: [] as unknown[],
    upgrades: [] as unknown[],
}));

vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({ activeEvent: mocks.event, eventId: 'e1', isHost: true }),
}));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: { planTiers: mocks.plans } }) }));
vi.mock('@/hooks/useBilling', () => ({ useUpgradeOptions: () => ({ data: mocks.upgrades, isLoading: false }) }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => true }));
vi.mock('@/hooks/useQrLinks', () => ({
    useEventQrLinks: () => ({ data: [], isLoading: false }),
    useEventQrLinkStats: () => ({ data: [{ qrLinkId: 'q1', joinCount: 0, remainingSlots: 50 }], isLoading: false }),
}));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: mocks.usage, isLoading: false }) }));
vi.mock('@/providers/FeedEditorFlagProvider', () => ({ useFeedEditorEnabled: () => true }));

function event(moduleKeys: string[]) {
    const modules = moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true, isAvailable: true, configuration: {} }));
    return {
        id: 'e1',
        title: 'Wedding',
        status: 'ACTIVE',
        deletedAt: null,
        suspended: false,
        schedule: { coverageEndsAt: null },
        modules,
        capabilities: capabilitiesOf(modules),
    };
}

describe('useInvitationsQrScreen', () => {
    it('counts members and joins only where guests can join', () => {
        mocks.event = event(['posts']);
        const full = renderHook(() => useInvitationsQrScreen()).result.current;
        expect(full.eventUsage).not.toBeNull();
        expect(full.qrLinkStats).toHaveLength(1);

        mocks.event = event(['save_my_date']);
        const invitation = renderHook(() => useInvitationsQrScreen()).result.current;
        expect(invitation.eventUsage).toBeNull();
        expect(invitation.qrLinkStats).toEqual([]);
    });

    it('says guests can upload on an invitation with a gallery, whatever the setting', () => {
        mocks.event = event(['save_my_date', 'gallery']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.rows).toEqual(['upload']);

        mocks.event = event(['posts', 'gallery']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.rows).toEqual(['join']);
    });

    it('suggests, once full, the first upgrade that takes more guests', () => {
        mocks.event = event(['posts']);
        mocks.usage = { planTier: 'P', memberLimit: 50, memberCount: 50 };
        mocks.plans = [eventPlan('ALL_50', ['posts'], { maxMembers: 50 }), eventPlan('FEED_100', ['posts'], { maxMembers: 100 })];
        mocks.upgrades = [{ planTierCode: 'ALL_50' }, { planTierCode: 'FEED_100' }];
        expect(renderHook(() => useInvitationsQrScreen()).result.current.nextPlanName).toBe('FEED_100');

        mocks.upgrades = [{ planTierCode: 'ALL_50' }];
        expect(renderHook(() => useInvitationsQrScreen()).result.current.nextPlanName).toBeUndefined();

        // A plan that takes no guests has no guest limit, which isn't more room.
        mocks.plans = [eventPlan('QR', ['gallery'], { requirements: { takesGuests: false, needsSchedule: true, needsVenue: false } })];
        mocks.upgrades = [{ planTierCode: 'QR' }];
        expect(renderHook(() => useInvitationsQrScreen()).result.current.nextPlanName).toBeUndefined();
        mocks.usage = { planTier: 'P', memberLimit: 50, memberCount: 1 };
    });

    it('names a plan that left the public list, by its code while the backend sends no name', () => {
        mocks.event = event(['posts']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('P');

        mocks.usage = { ...mocks.usage, planTierName: 'Story' };
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('Story');
    });
});
