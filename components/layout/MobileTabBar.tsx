'use client';

import type { CSSProperties } from 'react';

import { BusinessPageBar } from '@/components/business/BusinessPageBar';
import { EventPageBar } from '@/components/feed/phase/EventPageBar';
import { FeedPhaseBar } from '@/components/feed/phase/FeedPhaseBar';
import { ComposerFab } from '@/components/layout/mobile-tab-bar/ComposerFab';
import { OverviewFab } from '@/components/layout/mobile-tab-bar/OverviewFab';
import { LitePageBar } from '@/components/liteHome/LitePageBar';
import type { ElementSpan } from '@/hooks/useElementSpan';
import { useFeedBar } from '@/hooks/useFeedBar';
import { useHideMobileTabBarWhileTyping } from '@/hooks/useHideMobileTabBarWhileTyping';
import { useMobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import { useHasOpenOverlay } from '@/hooks/useOverlayPresence';
import { usePinchZoomBox } from '@/hooks/usePinchZoomBox';
import { isLiveLiteEvent, liteModulePages } from '@/lib/eventCapabilities';
import { cn } from '@/lib/utils';
import { useComposer } from '@/providers/ComposerProvider';
import { useActiveEvent } from '@/providers/EventProvider';
import { useMobileChrome } from '@/providers/MobileChromeProvider';

function barColumnStyle({ left, width }: ElementSpan) {
    return { '--bar-center': `${left + width / 2}px`, '--bar-room': `${width}px` } as CSSProperties;
}

// KAN-320: the app's one phone bar. The feed draws the bar it publishes (none while the host edits), on a computer too
// on the Invitation and Social Feed, centred on the feed's column; the event's other pages draw the same bar, worked out
// here; the business page draws its own, Your events · Your services · Home · Contact · account. Every other page has no
// bar. The lite bar is built around a gallery or wishbook page, so an event with only the invitation has the full event's
// bar.
export function MobileTabBar() {
    const { canComposePost, canComposeStory, canComposeSong } = useComposer();
    const { isComposerFabHidden, isMobileTabBarHidden } = useMobileChrome();
    const hasOpenOverlay = useHasOpenOverlay();
    const pinchZoomBox = usePinchZoomBox();
    useHideMobileTabBarWhileTyping();
    const activeEvent = useActiveEvent();
    const items = useMobileTabBarItems();
    const feedBar = useFeedBar(activeEvent?.id ?? null);
    const barOnFeed = items.isFeedPage ? feedBar : null;
    const desktopSpan = barOnFeed?.desktopSpan ?? null;
    const canCompose = canComposePost || canComposeStory || canComposeSong;
    // The FAB only belongs on the feed itself: any open modal, sheet, viewer or
    // menu popover animates it off screen until the last one closes.
    const showComposerFab = items.isFeedPage && canCompose && !barOnFeed;

    if (!items.showEventNavigation || !activeEvent) return null;

    const bar = barOnFeed ? (
        <FeedPhaseBar bar={barOnFeed} items={items} hidden={isMobileTabBarHidden} canCompose={canCompose} />
    ) : items.isEventPage && !items.isFeedPage && isLiveLiteEvent(activeEvent) && liteModulePages(activeEvent.modules).length > 0 ? (
        <LitePageBar event={activeEvent} items={items} hidden={isMobileTabBarHidden} />
    ) : items.isEventPage && !items.isFeedPage ? (
        <EventPageBar event={activeEvent} items={items} hidden={isMobileTabBarHidden} canCompose={canCompose} />
    ) : items.isBusinessPage ? (
        <BusinessPageBar homeHref={items.home.href} hidden={isMobileTabBarHidden} />
    ) : null;

    return (
        <>
            {/* Navigation */}
            {bar && (
                <div className={cn('pointer-events-none fixed inset-0 z-40', !desktopSpan && 'md:hidden')} style={pinchZoomBox}>
                    {/* While hidden it lets taps through to what is under it, such as the text toolbar. */}
                    <div
                        style={desktopSpan ? barColumnStyle(desktopSpan) : undefined}
                        className={cn(
                            'absolute bottom-0 left-1/2 w-full max-w-lg -translate-x-1/2',
                            // On a computer, over the feed's column: the menu and the right panel take the sides.
                            'md:left-(--bar-center) md:max-w-[min(32rem,var(--bar-room))]',
                            isMobileTabBarHidden ? 'pointer-events-none' : 'pointer-events-auto',
                        )}
                    >
                        {bar}
                    </div>
                </div>
            )}

            {/* Overview */}
            <OverviewFab raised={showComposerFab} hidden={hasOpenOverlay || isComposerFabHidden || isMobileTabBarHidden} />

            {/* Compose */}
            {showComposerFab && <ComposerFab hidden={hasOpenOverlay || isComposerFabHidden} />}
        </>
    );
}
