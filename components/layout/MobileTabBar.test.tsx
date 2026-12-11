import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MobileTabBar } from './MobileTabBar';

const mocks = vi.hoisted(() => ({ isFeedPage: false, isEventPage: true, feedBar: null as object | null }));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/providers/ComposerProvider', () => ({ useComposer: () => ({ canComposePost: true, canComposeStory: false, canComposeSong: false }) }));
vi.mock('@/providers/MobileChromeProvider', () => ({ useMobileChrome: () => ({ isComposerFabHidden: false, isMobileTabBarHidden: false }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => ({ id: 'e-1' }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: vi.fn() }) }));
vi.mock('@/hooks/useOverlayPresence', () => ({ useHasOpenOverlay: () => false }));
vi.mock('@/hooks/usePinchZoomBox', () => ({ usePinchZoomBox: () => undefined }));
vi.mock('@/hooks/useHideMobileTabBarWhileTyping', () => ({ useHideMobileTabBarWhileTyping: () => undefined }));
vi.mock('@/hooks/useFeedBar', () => ({ useFeedBar: () => mocks.feedBar }));
vi.mock('@/hooks/useMobileTabBarItems', () => ({
    useMobileTabBarItems: () => ({
        isFeedPage: mocks.isFeedPage,
        isEventPage: mocks.isEventPage,
        showEventNavigation: true,
        home: { href: '/events/e-1/feed', active: false },
        playlist: null,
        vendor: null,
        rsvp: null,
        inviteShare: { available: false },
        context: { items: [] },
    }),
}));
vi.mock('@/components/feed/phase/FeedPhaseBar', () => ({ FeedPhaseBar: () => <div data-testid="feed-bar" /> }));
vi.mock('@/components/feed/phase/EventPageBar', () => ({ EventPageBar: () => <div data-testid="event-page-bar" /> }));
vi.mock('@/components/layout/mobile-tab-bar/OverviewFab', () => ({ OverviewFab: () => null }));
vi.mock('@/components/layout/mobile-tab-bar/ComposerFab', () => ({ ComposerFab: () => <div data-testid="composer-fab" /> }));
vi.mock('@/components/layout/mobile-tab-bar/TabLink', () => ({ TabLink: () => <span>home</span> }));

describe('MobileTabBar', () => {
    afterEach(() => {
        cleanup();
        mocks.isFeedPage = false;
        mocks.isEventPage = true;
        mocks.feedBar = null;
    });

    it("draws the new bar on the event's other pages, such as the host pages", () => {
        render(<MobileTabBar />);
        expect(screen.getByTestId('event-page-bar')).toBeTruthy();
        expect(screen.queryByRole('navigation', { name: 'eventNavigation' })).toBeNull();
    });

    it('keeps the old tab bar on a page outside the event, such as /business', () => {
        mocks.isEventPage = false;
        render(<MobileTabBar />);
        expect(screen.getByRole('navigation', { name: 'eventNavigation' })).toBeTruthy();
        expect(screen.queryByTestId('event-page-bar')).toBeNull();
    });

    it('draws the bar the feed publishes on the feed', () => {
        mocks.isFeedPage = true;
        mocks.feedBar = { eventId: 'e-1' };
        render(<MobileTabBar />);
        expect(screen.getByTestId('feed-bar')).toBeTruthy();
        expect(screen.queryByTestId('composer-fab')).toBeNull();
    });

    it("keeps today's tab bar on the feed while it publishes no bar (the Invitation, edit mode)", () => {
        mocks.isFeedPage = true;
        render(<MobileTabBar />);
        expect(screen.getByRole('navigation', { name: 'eventNavigation' })).toBeTruthy();
        expect(screen.queryByTestId('event-page-bar')).toBeNull();
        expect(screen.getByTestId('composer-fab')).toBeTruthy();
    });
});
