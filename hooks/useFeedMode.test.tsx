import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useExpectedFeedMode, useFeedMode, useInvitationViewOpen } from '@/hooks/useFeedMode';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { storedFeedModePick } from '@/lib/feedModeStore';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

const nav = vi.hoisted(() => ({ search: '', pathname: '/events/e-1/feed' }));
const history = vi.hoisted(() => ({ replacePageUrl: vi.fn() }));
vi.mock('next/navigation', () => ({
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/lib/overlayHistory', () => history);

const SMD = [{ moduleKey: 'save_my_date', isAvailable: true, isEnabled: true }];
const event = (modules = SMD) =>
    ({
        id: 'e-1',
        modules,
        schedule: { startAt: '2026-12-20T15:00:00Z', timezone: 'Europe/Athens' },
        sessions: [],
    }) as unknown as EventDetailResponseDto;
const wrapper = ({ children }: { children: ReactNode }) => <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>;

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
});
afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
    nav.search = '';
    nav.pathname = '/events/e-1/feed';
    history.replacePageUrl.mockReset();
});

describe('useFeedMode', () => {
    it('opens Invitation before the event day', () => {
        const { result } = renderHook(() => useFeedMode(event()), { wrapper });
        expect(result.current).toMatchObject({ available: true, mode: 'invitation' });
    });

    it('switches, remembers the pick and keeps ?view= in step, without a router call', () => {
        const { result } = renderHook(() => useFeedMode(event()), { wrapper });
        act(() => result.current.select('feed'));
        expect(result.current.mode).toBe('feed');
        expect(storedFeedModePick('e-1')).toBe('{"mode":"feed","savedDay":"2026-12-01"}');
        expect(history.replacePageUrl).toHaveBeenCalledWith('/events/e-1/feed?view=feed');
    });

    it('opens the mode a link asks for and saves it as the pick', () => {
        nav.search = 'view=feed';
        const { result } = renderHook(() => useFeedMode(event()), { wrapper });
        expect(result.current.mode).toBe('feed');
        expect(storedFeedModePick('e-1')).toBe('{"mode":"feed","savedDay":"2026-12-01"}');
    });

    it('has no switch without Save my date, and ignores the param', () => {
        nav.search = 'view=feed';
        const { result } = renderHook(() => useFeedMode(event([])), { wrapper });
        expect(result.current).toMatchObject({ available: false, mode: null, pageMode: 'single', expected: 'single' });
        expect(storedFeedModePick('e-1')).toBeNull();
    });

    it('is always the invitation, with no switch, on an event sold as an invitation alone', () => {
        nav.search = 'view=feed';
        const invitationOnly = { ...event(), capabilities: { takesGuests: false } } as EventDetailResponseDto;
        const { result } = renderHook(() => useFeedMode(invitationOnly), { wrapper });
        expect(result.current).toMatchObject({ available: false, mode: null, pageMode: 'invitation', expected: 'invitation' });
        expect(storedFeedModePick('e-1')).toBeNull();
    });
});

describe('an unpaid event with the invitation', () => {
    const draft = (isAvailableForSetup?: boolean) =>
        ({
            ...event([{ moduleKey: 'save_my_date', isAvailable: false, isEnabled: true, isAvailableForSetup } as never]),
            status: 'DRAFT',
            deletedAt: null,
            capabilities: { takesGuests: true },
        }) as EventDetailResponseDto;

    it('is the invitation with no switch, whatever a link asks for', () => {
        nav.search = 'view=feed';
        const { result } = renderHook(() => useFeedMode(draft(true)), { wrapper });
        expect(result.current).toMatchObject({ available: false, mode: null, pageMode: 'invitation', expected: 'invitation' });
        expect(storedFeedModePick('e-1')).toBeNull();
    });

    it('is the one page from an older server', () => {
        const { result } = renderHook(() => useFeedMode(draft()), { wrapper });
        expect(result.current.pageMode).toBe('single');
    });
});

describe('useExpectedFeedMode', () => {
    it('answers the mode the page will open on, and saves nothing', () => {
        const { result } = renderHook(() => useExpectedFeedMode(event()), { wrapper });
        expect(result.current).toBe('invitation');
        nav.search = 'view=feed';
        expect(renderHook(() => useExpectedFeedMode(event()), { wrapper }).result.current).toBe('feed');
        expect(storedFeedModePick('e-1')).toBeNull();
    });

    it('answers the one page without Save my date, and nothing without an event', () => {
        expect(renderHook(() => useExpectedFeedMode(event([])), { wrapper }).result.current).toBe('single');
        expect(renderHook(() => useExpectedFeedMode(null), { wrapper }).result.current).toBeNull();
    });
});

describe('useInvitationViewOpen', () => {
    const open = (value: EventDetailResponseDto | null) => renderHook(() => useInvitationViewOpen(value), { wrapper }).result.current;

    it('follows the switch', () => {
        const mode = renderHook(() => useFeedMode(event()), { wrapper });
        const { result } = renderHook(() => useInvitationViewOpen(event()), { wrapper });
        expect(result.current).toBe(true);
        act(() => mode.result.current.select('feed'));
        expect(result.current).toBe(false);
        act(() => mode.result.current.select('invitation'));
        expect(result.current).toBe(true);
    });

    it('is off away from the feed page, without the switch, and with no event', () => {
        expect(open(event([]))).toBe(false);
        expect(open(null)).toBe(false);
        nav.pathname = '/events/e-1/manage';
        expect(open(event())).toBe(false);
    });
});
