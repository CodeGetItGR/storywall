'use client';

import { useEventRouteContext } from '@/components/routing/EventRouteGate';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useUpgradeOptions } from '@/hooks/useBilling';
import { useFeedChangesAllowed } from '@/hooks/useFeedChangesAllowed';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import { usePlanName } from '@/hooks/usePlanName';
import { useEventQrLinks, useEventQrLinkStats } from '@/hooks/useQrLinks';
import { useEventUsage } from '@/hooks/useUsage';
import { eventCapabilities } from '@/lib/eventCapabilities';
import { isEventWritable, isModuleAvailable } from '@/lib/eventLifecycle';
import { feedEditHref } from '@/lib/feedEditLink';
import { guestChoiceRows, guestsSeeInvitation } from '@/lib/invitationsQr';
import { eventPlanName } from '@/lib/ownPlan';
import { findPlanByCode } from '@/lib/planTiers';
import { isGalleryQrFeatureEnabled, isInvitationQrLink } from '@/lib/qrLinks';
import { routes } from '@/lib/routes';
import { firstUpgradeWith, takesMoreGuests } from '@/lib/upgradeOptions';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// Everything Invitations & QR codes shows, for a host or a planner (QR_READ).
export function useInvitationsQrScreen() {
    const { activeEvent, eventId, isHost } = useEventRouteContext();
    // A planner (QR_READ) sees the links only: stats, usage, upgrades and edits stay with hosts.
    const hostEventId = isHost ? eventId : null;
    const { data: qrLinks = [], isLoading: qrLinksLoading } = useEventQrLinks(eventId);
    const { data: qrLinkStats = [], isLoading: statsLoading } = useEventQrLinkStats(hostEventId);
    const { data: eventUsage = null, isLoading: usageLoading } = useEventUsage(hostEventId);
    const isPrimaryHost = useIsPrimaryHost();
    const feedEditorEnabled = useFeedEditorEnabled();
    const feedChangesAllowed = useFeedChangesAllowed();
    const { data: upgradeOptions = [], isLoading: upgradesLoading } = useUpgradeOptions(eventId, isHost && isPrimaryHost);
    const { data: appConfig } = useAppConfig();
    const planName = usePlanName();
    const currentPlan = eventUsage ? findPlanByCode(appConfig?.planTiers ?? [], 'EVENT', eventUsage.planTier) : undefined;

    const isWritable = isEventWritable(activeEvent?.status);
    const canWrite = isHost && isWritable;
    const memberLimit = eventUsage?.memberLimit ?? null;
    const memberCount = eventUsage?.memberCount ?? 0;
    const isFull = memberLimit !== null && memberCount >= memberLimit;
    const nextPlan = isFull
        ? firstUpgradeWith(upgradeOptions, appConfig?.planTiers ?? [], (plan) => takesMoreGuests(plan, memberLimit))?.plan
        : undefined;
    const isLoading = qrLinksLoading || statsLoading || usageLoading || upgradesLoading;
    // The gallery upload code isn't listed: scanning the join code offers uploading too (KAN-208).
    // The guest code lives on a lite event's home. Both are left out of this list and its count.
    const shareQrLinks = qrLinks.filter(isInvitationQrLink);
    const takesGuests = eventCapabilities(activeEvent)?.takesGuests ?? true;
    const rows = guestChoiceRows({
        takesGuests,
        // Guests open it as the signed-out feed, so only where that is out (in the demo, only with an invitation).
        showInvitation: feedEditorEnabled && guestsSeeInvitation(activeEvent),
        // The join code also uploads when the plan has photo uploads (KAN-208).
        uploads: isGalleryQrFeatureEnabled(activeEvent.modules),
        wishes: isModuleAvailable(activeEvent.modules, 'wishbook'),
    });

    return {
        eventId,
        isHost,
        isWritable,
        canWrite,
        isLoading,
        // Members are only counted where guests can join.
        eventUsage: takesGuests ? eventUsage : null,
        memberCount,
        memberLimit,
        // Only read with eventUsage: the capacity panel shows when usage exists.
        currentPlanName: eventPlanName(currentPlan, eventUsage, planName),
        nextPlanName: nextPlan && planName(nextPlan),
        upgradeHref: routes.events.manage(eventId, { tab: 'billing' }),
        // Joins, slots and limits: nothing to count where nobody can join.
        qrLinkStats: takesGuests ? qrLinkStats : [],
        shareQrLinks,
        // The invitation is edited on the event's feed.
        invitationEditHref: canWrite && feedChangesAllowed ? feedEditHref(eventId) : null,
        rows,
        eventTitle: activeEvent.title,
    };
}

export type InvitationsQrScreenState = ReturnType<typeof useInvitationsQrScreen>;
