'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useFeedClear } from '@/hooks/useFeedClear';
import { usePendingOnPage } from '@/hooks/usePendingOnPage';
import { useRolePromptOnce } from '@/hooks/useRolePromptOnce';
import { useMyVendorRole } from '@/hooks/useVendors';
import { guideAsksRole, isSetupRequest } from '@/lib/invitationSetup/opening';
import { canEditOwnRole, memberHasRole, ROLE_SHEET_PARAM, ROLE_SHEET_VALUE, withoutRoleSheetParam } from '@/lib/memberRoles';
import { subscribeMyRoleSheetRequests } from '@/lib/myRoleSheetRequests';
import { replacePageUrl } from '@/lib/overlayHistory';
import { routes } from '@/lib/routes';
import { useActiveEvent, useActiveMember, useContentAccessMode, useEventContextLoading, useIsHost } from '@/providers/EventProvider';

// The member's own role sheet. Chip taps open it through
// requestMyRoleSheet, with no URL change. ?sheet=role (tools menu, links) is a
// one-shot trigger: it is replaced away on the client as soon as it is seen and remembered, and the sheet opens only
// once it's gone, so Back (which the sheet's Modal handles) never lands on a URL that reopens it, and no server render
// happens. On the feed, what opens by itself (the trigger and the first-visit prompt) waits until the feed is clear: the
// invitation's opening would cover the sheet (KAN-349). That opening adds a history entry of its own, so a param still
// there by then would stay in the entry under it.
export function useMyRoleSheet() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const activeEvent = useActiveEvent();
    const member = useActiveMember();
    const isLoading = useEventContextLoading();
    const isDemoVisitor = useContentAccessMode() === 'demoVisitor';
    const isHost = useIsHost();

    const canPickRole = !isDemoVisitor && canEditOwnRole(activeEvent, member);
    // Vendors have their own profile sheet, so they never get the guest role sheet or prompt (nor a flash while we find out).
    // A host is never a vendor, and a role that cannot be picked needs no answer, so neither asks.
    const vendorRole = useMyVendorRole(isHost || !canPickRole ? null : (activeEvent?.id ?? null));
    const isGuestOnly = !vendorRole.isLoading && !vendorRole.data;
    const enabled = canPickRole && isGuestOnly;
    const requested = searchParams.get(ROLE_SHEET_PARAM) === ROLE_SHEET_VALUE;
    const [open, setOpen] = useState(false);
    const { pending, ask, settle } = usePendingOnPage(pathname);
    const feedPath = activeEvent ? routes.events.feed(activeEvent.id) : null;
    const feedClear = useFeedClear(activeEvent?.id ?? null);
    const waitsOnFeed = pathname === feedPath && !feedClear;

    useEffect(() => {
        if (!requested) return;
        replacePageUrl(withoutRoleSheetParam(pathname, searchParams.toString()));
        // The trigger param is consumed once; the sheet opens after it leaves the URL.
        ask();
    }, [ask, pathname, requested, searchParams]);

    useEffect(() => {
        // It waits for the vendor check, so a vendor's link is dropped instead of opening the guest sheet.
        if (!pending || requested || isLoading || vendorRole.isLoading || waitsOnFeed) return;
        settle();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Opens only once the trigger param is gone.
        if (enabled) setOpen(true);
    }, [enabled, isLoading, pending, requested, settle, vendorRole.isLoading, waitsOnFeed]);

    const openSheet = useCallback(() => setOpen(true), []);
    useEffect(() => subscribeMyRoleSheetRequests(openSheet), [openSheet]);
    const close = useCallback(() => setOpen(false), []);

    const noRole = member ? !memberHasRole(member) : false;
    // The invitation's setup guide asks its host itself, so no pop-up opens over it or right after it.
    const inGuide = isHost && (isSetupRequest(searchParams) || (activeEvent !== null && guideAsksRole(activeEvent, member?.id ?? null)));
    useRolePromptOnce({
        active: enabled && feedPath !== null && pathname === feedPath && !waitsOnFeed && !open && !pending && !requested && noRole && !inGuide,
        memberId: member?.id ?? null,
        onPromptAction: openSheet,
    });

    return { open: open && enabled, close, eventId: activeEvent?.id ?? null, member };
}
