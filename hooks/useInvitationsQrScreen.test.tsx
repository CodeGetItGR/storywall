import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useInvitationsQrScreen } from '@/hooks/useInvitationsQrScreen';
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';

const mocks = vi.hoisted(() => ({
    event: null as Record<string, unknown> | null,
    usage: { planTier: 'P', memberLimit: 50, memberCount: 1 } as Record<string, unknown>,
}));

vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({ activeEvent: mocks.event, eventId: 'e1', isHost: true }),
}));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: { planTiers: [] } }) }));
vi.mock('@/hooks/useBilling', () => ({ useUpgradeOptions: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => true }));
vi.mock('@/hooks/useQrLinks', () => ({
    useEventQrLinks: () => ({ data: [], isLoading: false }),
    useEventQrLinkStats: () => ({ data: [{ qrLinkId: 'q1', joinCount: 0, remainingSlots: 50 }], isLoading: false }),
}));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: mocks.usage, isLoading: false }) }));
vi.mock('@/providers/FeedEditorFlagProvider', () => ({ useFeedEditorEnabled: () => true }));

function event(moduleKeys: string[]) {
    const modules = moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true, isAvailable: true, configuration: {} }));
    return { id: 'e1', title: 'Wedding', status: 'ACTIVE', deletedAt: null, suspended: false, schedule: { coverageEndsAt: null }, modules, capabilities: capabilitiesOf(modules) };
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

    it('names a plan that left the public list, by its code while the backend sends no name', () => {
        mocks.event = event(['posts']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('P');

        mocks.usage = { ...mocks.usage, planTierName: 'Story' };
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('Story');
    });
});
