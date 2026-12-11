'use client';

import { Menu as MenuIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import { EventPageBar } from '@/components/feed/phase/EventPageBar';
import { FeedPhaseBar } from '@/components/feed/phase/FeedPhaseBar';
import { ComposerFab } from '@/components/layout/mobile-tab-bar/ComposerFab';
import { ContextNavSlot } from '@/components/layout/mobile-tab-bar/ContextNavSlot';
import { OverviewFab } from '@/components/layout/mobile-tab-bar/OverviewFab';
import { ShareInviteTab } from '@/components/layout/mobile-tab-bar/ShareInviteTab';
import { tabIconBoxClass, TabLabel } from '@/components/layout/mobile-tab-bar/TabLabel';
import { TabLink } from '@/components/layout/mobile-tab-bar/TabLink';
import { VendorTab } from '@/components/layout/mobile-tab-bar/VendorTab';
import { useFeedBar } from '@/hooks/useFeedBar';
import { useHideMobileTabBarWhileTyping } from '@/hooks/useHideMobileTabBarWhileTyping';
import { type MobileTabBarItems, useMobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import { useHasOpenOverlay } from '@/hooks/useOverlayPresence';
import { usePinchZoomBox } from '@/hooks/usePinchZoomBox';
import { cn } from '@/lib/utils';
import { useAccountPanel } from '@/providers/AccountPanelProvider';
import { useComposer } from '@/providers/ComposerProvider';
import { useActiveEvent } from '@/providers/EventProvider';
import { useMobileChrome } from '@/providers/MobileChromeProvider';

const HOME_ICON = '/icons/home.svg';

export function MobileTabBar() {
    const { canComposePost, canComposeStory, canComposeSong } = useComposer();
    const { isComposerFabHidden, isMobileTabBarHidden } = useMobileChrome();
    const hasOpenOverlay = useHasOpenOverlay();
    const pinchZoomBox = usePinchZoomBox();
    useHideMobileTabBarWhileTyping();
    const activeEvent = useActiveEvent();
    const items = useMobileTabBarItems();
    // KAN-320: on the feed the page's bar takes the tab bar's place, with the + in it; the event's other pages draw the
    // same bar below. The grid stays for the feed's Invitation and edit mode, and for pages outside the event (/business).
    const feedBar = useFeedBar(activeEvent?.id ?? null);
    const barOnFeed = items.isFeedPage ? feedBar : null;
    const canCompose = canComposePost || canComposeStory || canComposeSong;
    // The FAB only belongs on the feed itself: any open modal, sheet, viewer or
    // menu popover animates it off screen until the last one closes.
    const showComposerFab = items.isFeedPage && canCompose && !barOnFeed;

    if (!items.showEventNavigation) return null;

    return (
        <>
            {/* Navigation */}
            <div className="pointer-events-none fixed inset-0 z-40 md:hidden" style={pinchZoomBox}>
                {/* While hidden it lets taps through to what is under it, such as the text toolbar. */}
                <div
                    className={cn(
                        'absolute bottom-0 left-1/2 w-full max-w-lg -translate-x-1/2',
                        isMobileTabBarHidden ? 'pointer-events-none' : 'pointer-events-auto',
                    )}
                >
                    {barOnFeed ? (
                        <FeedPhaseBar bar={barOnFeed} items={items} hidden={isMobileTabBarHidden} canCompose={canCompose} />
                    ) : activeEvent && items.isEventPage && !items.isFeedPage ? (
                        // The event's other pages (host pages, tools): the same bar, worked out here.
                        <EventPageBar event={activeEvent} items={items} hidden={isMobileTabBarHidden} canCompose={canCompose} />
                    ) : (
                        <MobileTabGrid items={items} hidden={isMobileTabBarHidden} />
                    )}
                </div>
            </div>

            {/* Overview */}
            <OverviewFab raised={showComposerFab} hidden={hasOpenOverlay || isComposerFabHidden || isMobileTabBarHidden} />

            {/* Compose */}
            {showComposerFab && <ComposerFab hidden={hasOpenOverlay || isComposerFabHidden} />}
        </>
    );
}

// Today's tab bar: Home, the event's tabs and the account menu.
function MobileTabGrid({ items, hidden }: { items: MobileTabBarItems; hidden: boolean }) {
    const t = useTranslations('MobileTabBar');
    const { open: accountOpen, openAccount } = useAccountPanel();
    const { home, playlist, vendor, rsvp, inviteShare, context, pathname, searchParams } = items;
    // A vendor's bar has fewer tabs, so each one is named under its icon.
    const showLabels = vendor !== null;

    function handleHomeClick(event: MouseEvent<HTMLAnchorElement>) {
        if (!items.isFeedPage) return;

        event.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function handleDashboardMenuClick(event: MouseEvent<HTMLElement>) {
        const href = event.currentTarget.dataset.href;
        if (href) context.open(href);
    }

    const railColumnCount =
        1 + 1 + (vendor ? 1 : 0) + (playlist ? 1 : 0) + (rsvp ? 1 : 0) + (inviteShare.available ? 1 : 0) + (context.items.length > 0 ? 1 : 0);

    return (
        <nav
            aria-label={t('eventNavigation')}
            aria-hidden={hidden}
            className={cn(
                'grid h-16 min-w-0 overflow-hidden rounded-t-xl border border-b-0 border-border shadow-[0_-4px_18px_rgba(36,31,26,0.08)] backdrop-blur transition-[opacity,transform,box-shadow] duration-300 ease-out',
                hidden ? 'pointer-events-none translate-y-4 opacity-0 shadow-none' : 'translate-y-0 opacity-100',
            )}
            style={{
                backgroundImage: 'linear-gradient(to top, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.92) 58%, rgba(255,255,255,0.72) 100%)',
                gridTemplateColumns: `repeat(${railColumnCount}, minmax(0, 1fr))`,
            }}
        >
            {/* Home */}
            <div className="flex h-full items-center justify-center">
                <TabLink
                    href={home.href}
                    icon={HOME_ICON}
                    label={t('items.home')}
                    active={home.active}
                    showLabel={showLabels}
                    onClick={handleHomeClick}
                />
            </div>

            {/* Music */}
            {playlist && (
                <div className="flex h-full items-center justify-center">
                    <TabLink href={playlist.href} icon="/icons/music.svg" label={playlist.label} active={playlist.active} showLabel={showLabels} />
                </div>
            )}

            {/* Vendor page */}
            {vendor && (
                <div className="flex h-full items-center justify-center">
                    <VendorTab href={vendor.href} vendorType={vendor.vendorType} active={vendor.active} />
                </div>
            )}

            {/* RSVP */}
            {rsvp && (
                <div className="flex h-full items-center justify-center">
                    <TabLink href={rsvp.href} icon="/icons/rsvp.png" label={rsvp.label} active={rsvp.active} />
                </div>
            )}

            {/* Invite */}
            {inviteShare.available && (
                <div className="flex h-full items-center justify-center">
                    <ShareInviteTab copied={inviteShare.copied} onShare={inviteShare.share} />
                </div>
            )}

            {/* Event menu */}
            {context.items.length > 0 && (
                <div className="flex h-full items-center justify-center">
                    <ContextNavSlot
                        active={context.active}
                        forceMenu
                        TriggerIcon={context.TriggerIcon}
                        items={context.items}
                        menuLabel={context.label}
                        showLabel={showLabels}
                        pathname={pathname}
                        searchParams={searchParams}
                        onItemClick={handleDashboardMenuClick}
                    />
                </div>
            )}

            {/* Account menu */}
            <div className="flex h-full items-center justify-center">
                <button
                    type="button"
                    onClick={openAccount}
                    aria-label={t('openAccount')}
                    aria-haspopup="dialog"
                    aria-expanded={accountOpen}
                    className="flex h-full w-full items-center justify-center transition-colors hover:bg-surface-muted"
                >
                    <span className="flex flex-col items-center gap-0.5">
                        <span
                            className={cn(
                                'flex items-center justify-center transition-all duration-200',
                                tabIconBoxClass(showLabels),
                                accountOpen ? 'scale-105 opacity-100' : 'scale-100 opacity-50',
                            )}
                        >
                            <MenuIcon className="h-5.5 w-5.5 text-ink transition-all duration-200" aria-hidden="true" />
                        </span>
                        {showLabels && <TabLabel label={t('menu')} active={accountOpen} />}
                    </span>
                </button>
            </div>
        </nav>
    );
}
