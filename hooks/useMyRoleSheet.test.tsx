import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { useMyRoleSheet } from '@/hooks/useMyRoleSheet';
import { reportFeedClear } from '@/lib/feedClearStore';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';

const vendor = vi.hoisted(() => ({ value: { data: null as unknown, isLoading: false }, eventId: vi.fn() }));
const prompt = vi.hoisted(() => ({ active: vi.fn() }));
const nav = vi.hoisted(() => ({ search: '', path: '/events/e1/feed' }));
const host = vi.hoisted(() => ({ value: false }));
const context = vi.hoisted(() => ({ loading: false }));
const url = vi.hoisted(() => ({ replace: vi.fn() }));
const active = vi.hoisted(() => ({ event: { id: 'e1' } as object }));

vi.mock('next/navigation', () => ({ usePathname: () => nav.path, useSearchParams: () => new URLSearchParams(nav.search) }));
vi.mock('@/hooks/useVendors', () => ({
    useMyVendorRole: (eventId: string | null) => {
        vendor.eventId(eventId);
        return vendor.value;
    },
}));
vi.mock('@/hooks/useRolePromptOnce', () => ({ useRolePromptOnce: (args: { active: boolean }) => prompt.active(args.active) }));
vi.mock('@/lib/overlayHistory', () => ({
    replacePageUrl: (next: string) => {
        url.replace(next);
        nav.search = '';
    },
}));
vi.mock('@/lib/memberRoles', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/memberRoles')>()),
    canEditOwnRole: () => true,
}));
vi.mock('@/providers/EventProvider', () => ({
    useActiveEvent: () => active.event,
    useActiveMember: () => ({ id: 'm1', relationshipRole: null, customRelationshipRole: null }),
    useContentAccessMode: () => 'member',
    useEventContextLoading: () => context.loading,
    useIsHost: () => host.value,
}));

// The feed has said nothing is in the way, as it does for most visits.
let takeBack = () => {};
afterEach(() => {
    cleanup();
    takeBack();
});

beforeEach(() => {
    takeBack = reportFeedClear('e1');
    nav.path = '/events/e1/feed';
    prompt.active.mockReset();
    vendor.eventId.mockReset();
    url.replace.mockReset();
    vendor.value = { data: null, isLoading: false };
    host.value = false;
    context.loading = false;
    active.event = { id: 'e1' };
    nav.search = '';
});

describe('useMyRoleSheet role prompt', () => {
    it('is active for a guest without a role', () => {
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(true);
    });

    it('is never active for a vendor', () => {
        vendor.value = { data: { vendorType: 'MUSIC' }, isLoading: false };
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(false);
    });

    it('waits while the vendor role is loading', () => {
        vendor.value = { data: undefined, isLoading: true };
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(false);
    });
});

// A new wedding with an invitation: its setup guide asks the host for their role.
const guided = (over: object = {}) => ({
    id: 'e1',
    eventType: 'WEDDING',
    createdAt: EVERY_SECTION_SINCE,
    modules: storyModules(['save_my_date', 'member_roles']),
    brandingSettings: {},
    ...over,
});

describe('useMyRoleSheet and the invitation guide', () => {
    it('leaves the question to the guide for a host', () => {
        host.value = true;
        active.event = guided();
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(false);
    });

    it('still asks a guest of the same event', () => {
        active.event = guided();
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(true);
    });

    it.each([
        ['asks a host once someone else has closed the guide', 'someone-else', true],
        ['stays closed for the host who closed it', 'm1', false],
    ])('%s', (_name, memberId, asks) => {
        host.value = true;
        active.event = guided({ brandingSettings: { invitationSetup: 'closed', invitationSetupAsked: [memberId] } });
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(asks);
    });

    it('waits while a link is opening the guide', () => {
        host.value = true;
        nav.search = 'setup=1';
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(false);
    });

    it('still opens the sheet from its own link', () => {
        host.value = true;
        active.event = guided();
        nav.search = 'sheet=role';
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        act(() => rerender());
        expect(result.current.open).toBe(true);
    });
});

describe('useMyRoleSheet vendor role query', () => {
    it('asks for the guest event', () => {
        renderHook(() => useMyRoleSheet());
        expect(vendor.eventId).toHaveBeenLastCalledWith('e1');
    });

    it('does not ask for a host', () => {
        host.value = true;
        renderHook(() => useMyRoleSheet());
        expect(vendor.eventId).toHaveBeenLastCalledWith(null);
    });
});

describe('useMyRoleSheet ?sheet=role', () => {
    it('opens the sheet for a guest once the param is gone', () => {
        nav.search = 'sheet=role';
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        act(() => rerender());
        expect(url.replace).toHaveBeenCalled();
        expect(result.current.open).toBe(true);
    });

    it('drops the param without opening the sheet for a vendor', () => {
        nav.search = 'sheet=role';
        vendor.value = { data: { vendorType: 'MUSIC' }, isLoading: false };
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        act(() => rerender());
        expect(url.replace).toHaveBeenCalled();
        expect(result.current.open).toBe(false);
    });

    // By the time anything has loaded, another history entry may lie on top: the param would stay in this one.
    it.each([
        [
            'the vendor check',
            () => void (vendor.value = { data: undefined, isLoading: true }),
            () => void (vendor.value = { data: null, isLoading: false }),
        ],
        ['the event', () => void (context.loading = true), () => void (context.loading = false)],
    ])('takes the param out at once, and opens the sheet only after %s', (_what, loading, loaded) => {
        nav.search = 'sheet=role';
        loading();
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        expect(url.replace).toHaveBeenCalledWith('/events/e1/feed');
        act(() => rerender());
        expect(result.current.open).toBe(false);
        loaded();
        act(() => rerender());
        expect(result.current.open).toBe(true);
        expect(prompt.active).not.toHaveBeenCalledWith(true);
    });

    it('forgets the request once the check finds a vendor', () => {
        nav.search = 'sheet=role';
        vendor.value = { data: undefined, isLoading: true };
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        vendor.value = { data: { vendorType: 'MUSIC' }, isLoading: false };
        act(() => rerender());
        vendor.value = { data: null, isLoading: false };
        act(() => rerender());
        expect(result.current.open).toBe(false);
    });
});

// KAN-349: on the feed the invitation's opening may be up, and the sheet would open under it.
describe('useMyRoleSheet on the feed, until the feed is clear', () => {
    beforeEach(() => takeBack());

    it('asks nothing until then', () => {
        renderHook(() => useMyRoleSheet());
        expect(prompt.active).toHaveBeenLastCalledWith(false);
        act(() => {
            takeBack = reportFeedClear('e1');
        });
        expect(prompt.active).toHaveBeenLastCalledWith(true);
    });

    it('takes ?sheet=role out of the address at once, and opens the sheet after', () => {
        nav.search = 'sheet=role';
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        expect(url.replace).toHaveBeenCalledWith('/events/e1/feed');
        act(() => rerender());
        expect(result.current.open).toBe(false);
        act(() => {
            takeBack = reportFeedClear('e1');
        });
        expect(result.current.open).toBe(true);
        expect(prompt.active).not.toHaveBeenCalledWith(true);
    });

    it('forgets ?sheet=role when the feed is left first', () => {
        takeBack();
        nav.search = 'sheet=role';
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        act(() => rerender());
        nav.path = '/events/e1/tools';
        act(() => rerender());
        expect(result.current.open).toBe(false);
        nav.path = '/events/e1/feed';
        act(() => rerender());
        act(() => {
            takeBack = reportFeedClear('e1');
        });
        expect(result.current.open).toBe(false);
    });

    it('opens from ?sheet=role at once on every other page', () => {
        nav.path = '/events/e1/gallery';
        nav.search = 'sheet=role';
        const { result, rerender } = renderHook(() => useMyRoleSheet());
        act(() => rerender());
        expect(result.current.open).toBe(true);
    });
});
