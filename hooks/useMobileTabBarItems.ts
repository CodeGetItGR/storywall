'use client';

import { Settings, Wrench } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { ContextNavItem } from '@/components/layout/mobile-tab-bar/types';
import { isBusinessRoute, isEventPageRoute, isFeedRoute, isPathActive } from '@/components/layout/mobile-tab-bar/utils';
import { useInviteShare } from '@/hooks/useInviteShare';
import { useIsBarlessPage } from '@/hooks/useIsBarlessPage';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { useHostMenuItems, useToolsMenuItems } from '@/hooks/useToolsMenuItems';
import { useMyVendorRole } from '@/hooks/useVendors';
import { openAnnouncementComposerFromHref } from '@/lib/announcementComposer';
import { eventHomeHref } from '@/lib/eventCapabilities';
import { isEventDeleted } from '@/lib/eventLifecycle';
import { openMyRoleSheetFromHref } from '@/lib/myRoleSheetRequests';
import { routes } from '@/lib/routes';
import { useActiveEvent, useEventContextLoading, useIsHost, useRouteEventId } from '@/providers/EventProvider';

const HOME_HREF = routes.feed;

// The phone tab bar's items for the active event, and whether each is on screen. The feed's bar (KAN-320) lists the
// same items in its ☰ sheet.
export function useMobileTabBarItems() {
    const t = useTranslations('MobileTabBar');
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams().toString();
    const activeEvent = useActiveEvent();
    const moduleCopy = useModuleCopy(activeEvent?.eventType);
    const isHost = useIsHost();
    const routeEventId = useRouteEventId();
    // A host is never a vendor (Jira KAN-35). Only on event routes, like the tools menu.
    const vendor = useMyVendorRole(isHost ? null : routeEventId).data ?? null;
    const isLoading = useEventContextLoading();
    const isBarlessPage = useIsBarlessPage();
    const isDraft = activeEvent?.status === 'DRAFT';
    const isDeleted = isEventDeleted(activeEvent);
    const homeHref = activeEvent ? eventHomeHref(activeEvent) : HOME_HREF;

    const availableModules = new Set(activeEvent?.modules.filter((module) => module.isAvailable).map((module) => module.moduleKey) ?? []);
    const playlistHref = activeEvent && availableModules.has('playlist') && !isDeleted ? routes.events.tools.playlist(activeEvent.id) : null;
    const rsvpHref =
        activeEvent && isHost && !isDraft && !isDeleted && availableModules.has('rsvp') ? routes.events.manage(activeEvent.id, { tab: 'rsvp' }) : null;
    const hostItems = useHostMenuItems();
    const toolItems = useToolsMenuItems();
    const inviteShare = useInviteShare();
    const contextItems: ContextNavItem[] = activeEvent
        ? isHost
            ? [
                  ...hostItems,
                  // Hosts answer RSVPs from the dashboard's RSVP section, not the guest self-RSVP tool.
                  ...(isDraft ? [] : toolItems.filter((item) => item.key !== 'rsvp')),
              ]
            : // A vendor's own page has its own tab.
              toolItems.filter((item) => item.key !== 'vendorMe')
        : [];
    const vendorHref = activeEvent && vendor ? routes.events.tools.vendorMe(activeEvent.id) : null;

    // A menu item that opens a sheet or the composer does that; any other goes to its page.
    const openContextItem = useCallback(
        (href: string) => {
            if (!openMyRoleSheetFromHref(href) && !openAnnouncementComposerFromHref(href)) router.push(href);
        },
        [router],
    );

    return {
        pathname,
        searchParams,
        isHost,
        isFeedPage: isFeedRoute(pathname),
        isEventPage: isEventPageRoute(pathname),
        isBusinessPage: isBusinessRoute(pathname),
        showEventNavigation: !isLoading && Boolean(activeEvent) && !isBarlessPage,
        home: { href: homeHref, active: isPathActive(pathname, homeHref) || isPathActive(pathname, HOME_HREF) },
        playlist: playlistHref
            ? { href: playlistHref, label: moduleCopy('playlist').name, active: isPathActive(pathname, playlistHref) }
            : null,
        vendor: vendor && vendorHref ? { href: vendorHref, vendorType: vendor.vendorType, active: isPathActive(pathname, vendorHref) } : null,
        rsvp: rsvpHref ? { href: rsvpHref, label: moduleCopy('rsvp').name, active: isPathActive(pathname, rsvpHref, searchParams) } : null,
        inviteShare,
        context: {
            items: contextItems,
            active: contextItems.some((item) => isPathActive(pathname, item.href, searchParams)),
            TriggerIcon: isHost ? Settings : Wrench,
            label: isHost ? t('eventMenu') : t('toolsMenu'),
            open: openContextItem,
        },
    };
}

export type MobileTabBarItems = ReturnType<typeof useMobileTabBarItems>;
