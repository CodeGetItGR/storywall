import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAnnouncementComposerTrigger } from '@/hooks/useAnnouncementComposerTrigger';
import { openAnnouncementComposerFromHref } from '@/lib/announcementComposer';
import { reportFeedClear } from '@/lib/feedClearStore';

const mocks = vi.hoisted(() => ({
    pathname: '/events/e1/feed',
    search: 'compose=announcement',
    canAnnounce: true,
    vendorLoading: false,
    open: vi.fn(),
    replace: vi.fn(),
}));

vi.mock('next/navigation', () => ({
    usePathname: () => mocks.pathname,
    useSearchParams: () => new URLSearchParams(mocks.search),
}));
vi.mock('@/lib/overlayHistory', () => ({
    replacePageUrl: (url: string) => {
        mocks.replace(url);
        mocks.search = new URL(url, 'http://local').search.slice(1);
    },
}));
vi.mock('@/providers/composer/ComposerContext', () => ({
    useComposer: () => ({ canAnnounce: mocks.canAnnounce, openAnnouncementComposer: mocks.open }),
}));
vi.mock('@/providers/EventProvider', () => ({
    useEventContextLoading: () => false,
    useIsHost: () => false,
    useRouteEventId: () => 'e1',
}));
vi.mock('@/hooks/useVendors', () => ({ useMyVendorRole: () => ({ isLoading: mocks.vendorLoading }) }));

// Nothing in the way of the feed, unless a test says so.
let coverFeed = () => {};

beforeEach(() => {
    coverFeed = reportFeedClear('e1');
    mocks.pathname = '/events/e1/feed';
    mocks.search = 'compose=announcement';
    mocks.canAnnounce = true;
    mocks.vendorLoading = false;
    mocks.open.mockReset();
    mocks.replace.mockReset();
});
afterEach(() => {
    cleanup();
    coverFeed();
});

describe('useAnnouncementComposerTrigger', () => {
    it('drops the param, then opens the composer in Announcement mode', () => {
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        expect(mocks.replace).toHaveBeenCalledWith('/events/e1/feed');
        rerender();
        expect(mocks.open).toHaveBeenCalledTimes(1);
    });

    it("drops a guest's link without opening anything", () => {
        mocks.canAnnounce = false;
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        rerender();
        expect(mocks.replace).toHaveBeenCalledWith('/events/e1/feed');
        expect(mocks.open).not.toHaveBeenCalled();
    });

    it('waits for the vendor role before deciding', () => {
        mocks.vendorLoading = true;
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        rerender();
        expect(mocks.open).not.toHaveBeenCalled();
        mocks.vendorLoading = false;
        rerender();
        expect(mocks.open).toHaveBeenCalledTimes(1);
    });

    // The invitation's opening would cover the composer, and its history entry would keep a param still in the address.
    it('drops the param at once and opens the composer when the opening is over', () => {
        coverFeed();
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        rerender();
        expect(mocks.replace).toHaveBeenCalledWith('/events/e1/feed');
        expect(mocks.open).not.toHaveBeenCalled();
        act(() => {
            coverFeed = reportFeedClear('e1');
        });
        expect(mocks.open).toHaveBeenCalledTimes(1);
    });

    it('forgets the request when its page is left first, and does not take it up again there', () => {
        coverFeed();
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        rerender();
        mocks.pathname = '/events/e2/feed';
        rerender();
        mocks.pathname = '/events/e1/tools';
        rerender();
        mocks.pathname = '/events/e1/feed';
        rerender();
        act(() => {
            coverFeed = reportFeedClear('e1');
        });
        expect(mocks.open).not.toHaveBeenCalled();
    });

    it('waits for nothing away from the feed', () => {
        coverFeed();
        mocks.pathname = '/events/e1/tools';
        const { rerender } = renderHook(() => useAnnouncementComposerTrigger());
        rerender();
        expect(mocks.open).toHaveBeenCalledTimes(1);
    });

    it('opens in place for a link to the page it is on', () => {
        mocks.search = '';
        window.history.replaceState({}, '', '/events/e1/feed');
        renderHook(() => useAnnouncementComposerTrigger());
        expect(openAnnouncementComposerFromHref('/events/e1/feed?compose=announcement')).toBe(true);
        expect(mocks.open).toHaveBeenCalledTimes(1);
    });
});
