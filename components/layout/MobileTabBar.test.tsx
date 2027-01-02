import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MobileTabBar } from './MobileTabBar';

const mocks = vi.hoisted(() => ({
    isFeedPage: false,
    isEventPage: true,
    isBusinessPage: false,
    feedBar: null as object | null,
    lite: false,
    litePages: ['gallery'],
    showEventNavigation: true,
}));

vi.mock('@/providers/ComposerProvider', () => ({ useComposer: () => ({ canComposePost: true, canComposeStory: false, canComposeSong: false }) }));
vi.mock('@/providers/MobileChromeProvider', () => ({ useMobileChrome: () => ({ isComposerFabHidden: false, isMobileTabBarHidden: false }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => ({ id: 'e-1', eventType: 'WEDDING', modules: [] }) }));
vi.mock('@/lib/eventCapabilities', () => ({ isLiveLiteEvent: () => mocks.lite, liteModulePages: () => mocks.litePages }));
vi.mock('@/components/liteHome/LitePageBar', () => ({ LitePageBar: () => <div data-testid="lite-page-bar" /> }));
vi.mock('@/hooks/useOverlayPresence', () => ({ useHasOpenOverlay: () => false }));
vi.mock('@/hooks/usePinchZoomBox', () => ({ usePinchZoomBox: () => undefined }));
vi.mock('@/hooks/useHideMobileTabBarWhileTyping', () => ({ useHideMobileTabBarWhileTyping: () => undefined }));
vi.mock('@/hooks/useFeedBar', () => ({ useFeedBar: () => mocks.feedBar }));
vi.mock('@/hooks/useMobileTabBarItems', () => ({
    useMobileTabBarItems: () => ({
        isFeedPage: mocks.isFeedPage,
        isEventPage: mocks.isEventPage,
        isBusinessPage: mocks.isBusinessPage,
        showEventNavigation: mocks.showEventNavigation,
        home: { href: '/events/e-1/feed', active: false },
    }),
}));
vi.mock('@/components/feed/phase/FeedPhaseBar', () => ({ FeedPhaseBar: () => <div data-testid="feed-bar" /> }));
vi.mock('@/components/feed/phase/EventPageBar', () => ({ EventPageBar: () => <div data-testid="event-page-bar" /> }));
vi.mock('@/components/business/BusinessPageBar', () => ({
    BusinessPageBar: ({ homeHref }: { homeHref: string }) => <div data-testid="business-page-bar" data-home={homeHref} />,
}));
vi.mock('@/components/layout/mobile-tab-bar/OverviewFab', () => ({ OverviewFab: () => <div data-testid="overview-fab" /> }));
vi.mock('@/components/layout/mobile-tab-bar/ComposerFab', () => ({ ComposerFab: () => <div data-testid="composer-fab" /> }));

const BARS = ['feed-bar', 'event-page-bar', 'lite-page-bar', 'business-page-bar'];
const barsOnScreen = () => BARS.filter((id) => screen.queryByTestId(id));

describe('MobileTabBar', () => {
    afterEach(() => {
        cleanup();
        mocks.isFeedPage = false;
        mocks.isEventPage = true;
        mocks.isBusinessPage = false;
        mocks.feedBar = null;
        mocks.lite = false;
        mocks.litePages = ['gallery'];
        mocks.showEventNavigation = true;
    });

    it('draws the lite bar for a gallery or wishbook event, and the usual one for an invitation-only event', () => {
        mocks.lite = true;
        const { unmount } = render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual(['lite-page-bar']);
        unmount();
        mocks.litePages = [];
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual(['event-page-bar']);
    });

    it("draws the event's bar on its other pages, such as the host pages", () => {
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual(['event-page-bar']);
    });

    it('draws the bar the feed publishes on the feed', () => {
        mocks.isFeedPage = true;
        mocks.feedBar = { eventId: 'e-1' };
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual(['feed-bar']);
        expect(screen.queryByTestId('composer-fab')).toBeNull();
    });

    // Owner, 2026-12-29: the Invitation and Social Feed have the bar on a computer too, over the feed's column.
    it('keeps the bar to phones, unless the feed gives it the column to stand on on a computer', () => {
        mocks.isFeedPage = true;
        mocks.feedBar = { eventId: 'e-1', desktopSpan: null };
        const { unmount } = render(<MobileTabBar />);
        expect(screen.getByTestId('feed-bar').closest('.fixed')).toHaveClass('md:hidden');
        unmount();
        mocks.feedBar = { eventId: 'e-1', desktopSpan: { left: 100, width: 700 } };
        render(<MobileTabBar />);
        const bar = screen.getByTestId('feed-bar');
        expect(bar.closest('.fixed')).not.toHaveClass('md:hidden');
        expect(bar.parentElement!.style.getPropertyValue('--bar-center')).toBe('450px');
    });

    it('draws no bar on the feed while it publishes none (edit mode)', () => {
        mocks.isFeedPage = true;
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual([]);
        expect(screen.queryByRole('navigation')).toBeNull();
    });

    it("draws the business page's own bar there, with Home back to the event", () => {
        mocks.isEventPage = false;
        mocks.isBusinessPage = true;
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual(['business-page-bar']);
        expect(screen.getByTestId('business-page-bar').dataset.home).toBe('/events/e-1/feed');
    });

    it('draws no bar and no Overview button where the event has no navigation, such as checkout', () => {
        mocks.showEventNavigation = false;
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual([]);
        expect(screen.queryByTestId('overview-fab')).toBeNull();
    });

    it('draws no bar on other pages outside the event', () => {
        mocks.isEventPage = false;
        render(<MobileTabBar />);
        expect(barsOnScreen()).toEqual([]);
    });
});
