'use client';

import { Music4 } from 'lucide-react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useUpgradeOptions } from '@/hooks/useBilling';
import { useInvitationViewOpen } from '@/hooks/useFeedMode';
import { useGallerySummary } from '@/hooks/useGalleryArchive';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { usePlanName } from '@/hooks/usePlanName';
import { useEventQrLinks } from '@/hooks/useQrLinks';
import { type ToolMenuItem, useHostMenuItems, useToolsMenuItems } from '@/hooks/useToolsMenuItems';
import { useEventUsage } from '@/hooks/useUsage';
import { useWishbook } from '@/hooks/useWishbook';
import { eventCapabilities } from '@/lib/eventCapabilities';
import { isEventDeleted } from '@/lib/eventLifecycle';
import { eventPlanName } from '@/lib/ownPlan';
import { findPlanByCode } from '@/lib/planTiers';
import { isInvitationQrLink } from '@/lib/qrLinks';
import { routes } from '@/lib/routes';
import { firstUpgradeWith, hasMoreThan, takesMoreGuests } from '@/lib/upgradeOptions';
import { useActiveEvent, useEventContextLoading, useIsHost } from '@/providers/EventProvider';

// Gathers everything RightContextPanel renders. Draft events hide every
// summary except plan usage — there's nothing to report yet (no RSVPs,
// media, or wishbook entries can exist before the event goes live). For
// non-host members the panel only ever shows their plain tool links (same
// set MobileTabBar's member context menu shows), so every host-only
// summary/fetch below is also gated on `isHost`.
// `liteHome` is the panel beside a lite event's home: the page itself already shows its gallery and wishbook,
// their counts and the guest code, so the panel keeps to manage and the plan.
export function useRightContextPanel({ liteHome = false }: { liteHome?: boolean } = {}) {
    const activeEvent = useActiveEvent();
    const moduleCopy = useModuleCopy(activeEvent?.eventType);
    const isHost = useIsHost();
    const isPrimaryHost = useIsPrimaryHost();
    const isLoading = useEventContextLoading();
    // Deleted events keep no plan, no upgrade path and no live counts —
    // every summary below is a write surface or a number that can't change.
    const isDeleted = isEventDeleted(activeEvent);
    const { data: eventUsage = null } = useEventUsage(isHost && !isDeleted ? (activeEvent?.id ?? null) : null);
    const { data: appConfig } = useAppConfig();
    const planName = usePlanName();

    const isDraft = activeEvent?.status === 'DRAFT';
    // Only the main host may list upgrades; the server answers 4006 to anyone else.
    const { data: upgradeOptions = [] } = useUpgradeOptions(isPrimaryHost && !isDeleted ? (activeEvent?.id ?? null) : null, !isDraft);
    const availableModuleKeys = new Set((activeEvent?.modules ?? []).filter((module) => module.isAvailable).map((module) => module.moduleKey));

    const isLiveHost = isHost && !isDraft && !isDeleted;
    const showRsvpSummary = isLiveHost && availableModuleKeys.has('rsvp');
    const showMediaSummary = isLiveHost && !liteHome && availableModuleKeys.has('gallery');
    const showWishbookSummary = isLiveHost && !liteHome && availableModuleKeys.has('wishbook');
    // A lite event has no upload or share links: its one guest code sits in the home's quick actions.
    const showsLinks = isLiveHost && Boolean(eventCapabilities(activeEvent)?.showsShareLinks);
    const showInvitationsQr = showsLinks;

    const gallerySummary = useGallerySummary(activeEvent?.id ?? null, showMediaSummary);
    const wishbook = useWishbook(showWishbookSummary ? (activeEvent?.id ?? null) : null);
    const qrLinks = useEventQrLinks(showInvitationsQr ? (activeEvent?.id ?? null) : null);

    // Same set the MobileTabBar's host context menu shows: dashboard,
    // plus every available tool except the guest self-RSVP flow (hosts answer
    // RSVPs from the dashboard's RSVP section, already linked in that menu).
    // The share links are excluded here — they get their own section below
    // instead of sitting in this flat list.
    const hostItemsForActions = useHostMenuItems().filter((item) => item.key !== 'invitationsQr');
    const toolItems = useToolsMenuItems();
    // The shared tools menu leaves the playlist out because MobileTabBar gives
    // it its own tab; the desktop host actions have no such tab, so add it here.
    // Not on the Invitation, as in the phone's ☰ (owner, 2026-12-27).
    const invitationOpen = useInvitationViewOpen(activeEvent);
    const playlistItems: ToolMenuItem[] =
        isLiveHost && !liteHome && !invitationOpen && activeEvent && availableModuleKeys.has('playlist')
            ? [
                  {
                      key: 'playlist',
                      href: routes.events.tools.playlist(activeEvent.id),
                      icon: Music4,
                      label: moduleCopy('playlist').name,
                      description: moduleCopy('playlist').description,
                  },
              ]
            : [];
    const actionItems = !isHost
        ? toolItems
        : isDraft
          ? hostItemsForActions
          : liteHome
            ? hostItemsForActions
            : [...hostItemsForActions, ...toolItems.filter((item) => item.key !== 'rsvp'), ...playlistItems];

    const planTiers = appConfig?.planTiers ?? [];
    const currentPlan = eventUsage ? findPlanByCode(planTiers, 'EVENT', eventUsage.planTier) : undefined;
    // The first upgrade, or once something is full the first with more of it. Storage bought apart stays with the event,
    // so the plans' own storage is compared.
    const storageFull = eventUsage && eventUsage.storageLimitBytes !== null && eventUsage.storageBytes >= eventUsage.storageLimitBytes;
    const membersFull =
        eventUsage &&
        (eventCapabilities(activeEvent)?.takesGuests ?? true) &&
        eventUsage.memberLimit !== null &&
        eventUsage.memberCount >= eventUsage.memberLimit;
    const nextUpgrade = firstUpgradeWith(
        upgradeOptions,
        planTiers,
        (plan) =>
            (!storageFull || hasMoreThan(plan.storageBytes, eventUsage.planStorageBytes ?? eventUsage.storageLimitBytes ?? 0)) &&
            (!membersFull || takesMoreGuests(plan, eventUsage.memberLimit ?? 0)),
    );
    const globallyEnabledModules = (appConfig?.modules ?? []).filter((module_) => module_.isEnabled);
    const enabledModuleKeys = new Set(globallyEnabledModules.map((module_) => module_.moduleKey));
    const includedModuleKeys =
        currentPlan?.moduleKeys.filter((moduleKey) => enabledModuleKeys.has(moduleKey) && availableModuleKeys.has(moduleKey)) ?? [];

    return {
        visible: !isLoading && Boolean(activeEvent) && (isHost || actionItems.length > 0),
        isHost,
        activeEvent,
        isDraft,
        eventUsage,
        currentPlanName: eventPlanName(currentPlan, eventUsage, planName),
        nextPlanName: nextUpgrade && planName(nextUpgrade.plan),
        includedModuleKeys,
        actionItems,
        showRsvpSummary,
        rsvpTitle: moduleCopy('rsvp').name,
        rsvpSummary: activeEvent?.rsvpSummary ?? null,
        showMediaSummary,
        mediaSummary: gallerySummary.data ?? null,
        showInvitationsQr,
        invitationsQrCount: (qrLinks.data ?? []).filter((link) => isInvitationQrLink(link) && link.status !== 'REVOKED').length,
        showWishbookSummary,
        wishbookTitle: moduleCopy('wishbook').name,
        wishbookEntries: wishbook.data?.pages[0]?.content.slice(0, 2) ?? [],
        wishbookTotal: wishbook.data?.pages[0]?.page.totalElements ?? 0,
    };
}

export type UseRightContextPanelResult = ReturnType<typeof useRightContextPanel>;
