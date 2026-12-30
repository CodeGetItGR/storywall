import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useRightContextPanel } from '@/hooks/useRightContextPanel';
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';
import { eventPlan } from '@/lib/__fixtures__/eventPlans';

const mocks = vi.hoisted(() => ({
    activeEvent: null as Record<string, unknown> | null,
    hostItems: [] as { key: string }[],
    toolItems: [] as { key: string }[],
    invitationOpen: false,
    config: undefined as Record<string, unknown> | undefined,
    upgrades: [] as unknown[],
    usage: null as Record<string, unknown> | null,
}));

vi.mock('@/providers/EventProvider', () => ({
    useActiveEvent: () => mocks.activeEvent,
    useEventContextLoading: () => false,
    useIsHost: () => true,
}));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: mocks.config }) }));
vi.mock('@/hooks/useBilling', () => ({ useUpgradeOptions: () => ({ data: mocks.upgrades }) }));
vi.mock('@/hooks/useFeedMode', () => ({ useInvitationViewOpen: () => mocks.invitationOpen }));
vi.mock('@/hooks/useGalleryArchive', () => ({ useGallerySummary: () => ({ data: null }) }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => true }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (moduleKey: string) => ({ name: moduleKey, description: '' }) }));
vi.mock('@/hooks/useQrLinks', () => ({ useEventQrLinks: () => ({ data: [] }) }));
vi.mock('@/hooks/useToolsMenuItems', () => ({ useHostMenuItems: () => mocks.hostItems, useToolsMenuItems: () => mocks.toolItems }));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: mocks.usage }) }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useWishbook', () => ({ useWishbook: () => ({ data: undefined }) }));

const galleryWithQr = { moduleKey: 'gallery', isEnabled: true, isAvailable: true, configuration: { qrUploadEnabled: true } };

function event(modules: { moduleKey: string; isEnabled: boolean; isAvailable: boolean }[]) {
    return { id: 'e1', status: 'ACTIVE', deletedAt: null, modules, capabilities: capabilitiesOf(modules) };
}

describe('useRightContextPanel links', () => {
    beforeEach(() => {
        mocks.activeEvent = null;
        mocks.hostItems = [];
        mocks.toolItems = [];
    });

    it('shows the share links on a full event', () => {
        mocks.activeEvent = event([{ moduleKey: 'posts', isEnabled: true, isAvailable: true }, galleryWithQr]);
        const { result } = renderHook(() => useRightContextPanel());
        expect(result.current.showInvitationsQr).toBe(true);
    });

    it('hides them on a lite event, whose one guest code sits in the home quick actions', () => {
        mocks.activeEvent = event([galleryWithQr]);
        const { result } = renderHook(() => useRightContextPanel());
        expect(result.current.showInvitationsQr).toBe(false);
    });
});

describe('the plan the panel suggests', () => {
    const usage = {
        planTier: 'FEED_100',
        planTierName: 'Feed',
        storageBytes: 1,
        planStorageBytes: 10,
        storageLimitBytes: 10,
        memberCount: 1,
        memberLimit: 100,
    };

    beforeEach(() => {
        mocks.activeEvent = event([{ moduleKey: 'posts', isEnabled: true, isAvailable: true }]);
        mocks.config = {
            modules: [],
            planTiers: [
                eventPlan('FEED_100', ['posts'], { maxMembers: 100, storageBytes: 10 }),
                eventPlan('ALL_100', ['posts'], { maxMembers: 100, storageBytes: 20 }),
                eventPlan('ALL_200', ['posts'], { maxMembers: 200, storageBytes: 20 }),
            ],
        };
        mocks.upgrades = [{ planTierCode: 'ALL_100' }, { planTierCode: 'ALL_200' }];
    });
    afterEach(() => {
        mocks.config = undefined;
        mocks.upgrades = [];
        mocks.usage = null;
    });

    const suggested = (overrides: Record<string, unknown>) => {
        mocks.usage = { ...usage, ...overrides };
        return renderHook(() => useRightContextPanel()).result.current.nextPlanName;
    };

    it('is the first upgrade while nothing is full', () => {
        expect(suggested({})).toBe('ALL_100');
    });

    it('has more of what is full', () => {
        expect(suggested({ memberCount: 100 })).toBe('ALL_200');
        expect(suggested({ storageBytes: 10 })).toBe('ALL_100');
        // Storage bought apart stays with the event, so the plans' own storage is compared.
        expect(suggested({ storageBytes: 25, storageLimitBytes: 25 })).toBe('ALL_100');
    });

    it('is never a plan that takes no guests once the guests are full', () => {
        mocks.config = {
            modules: [],
            planTiers: [eventPlan('QR', ['gallery'], { requirements: { takesGuests: false, needsSchedule: true, needsVenue: false } })],
        };
        mocks.upgrades = [{ planTierCode: 'QR' }];
        expect(suggested({ memberCount: 100 })).toBeUndefined();
    });

    it('is left out when no upgrade has more', () => {
        mocks.upgrades = [{ planTierCode: 'ALL_100' }];
        expect(suggested({ memberCount: 100 })).toBeUndefined();
    });
});

describe('useRightContextPanel beside a lite home', () => {
    const wishbook = { moduleKey: 'wishbook', isEnabled: true, isAvailable: true };

    beforeEach(() => {
        mocks.activeEvent = event([galleryWithQr, wishbook]);
        mocks.hostItems = [{ key: 'manage' }];
        mocks.toolItems = [{ key: 'gallery' }, { key: 'wishbook' }];
    });

    it('keeps to manage, without the tools or the counts the home already shows', () => {
        const { result } = renderHook(() => useRightContextPanel({ liteHome: true }));
        expect(result.current.actionItems.map((item) => item.key)).toEqual(['manage']);
        expect(result.current.showMediaSummary).toBe(false);
        expect(result.current.showWishbookSummary).toBe(false);
        expect(result.current.showInvitationsQr).toBe(false);
    });

    it('leaves the feed panel as it was', () => {
        const { result } = renderHook(() => useRightContextPanel());
        expect(result.current.actionItems.map((item) => item.key)).toEqual(['manage', 'gallery', 'wishbook']);
        expect(result.current.showMediaSummary).toBe(true);
        expect(result.current.showWishbookSummary).toBe(true);
    });
});

describe('useRightContextPanel music', () => {
    const keys = () => renderHook(() => useRightContextPanel()).result.current.actionItems.map((item) => item.key);

    beforeEach(() => {
        mocks.activeEvent = event([
            { moduleKey: 'posts', isEnabled: true, isAvailable: true },
            { moduleKey: 'playlist', isEnabled: true, isAvailable: true },
        ]);
        mocks.hostItems = [{ key: 'manage' }];
        mocks.toolItems = [];
        mocks.invitationOpen = false;
    });

    // Owner, 2026-12-27: no music on the Invitation, on a computer too.
    it('is a link of its own, but not while the Invitation is open', () => {
        expect(keys()).toEqual(['manage', 'playlist']);
        mocks.invitationOpen = true;
        expect(keys()).toEqual(['manage']);
    });
});
