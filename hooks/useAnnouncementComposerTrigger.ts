'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useFeedClear } from '@/hooks/useFeedClear';
import { useMyVendorRole } from '@/hooks/useVendors';
import { isAnnouncementComposeRequest, subscribeAnnouncementComposerRequests, withoutComposeParam } from '@/lib/announcementComposer';
import { replacePageUrl } from '@/lib/overlayHistory';
import { routes } from '@/lib/routes';
import { useComposer } from '@/providers/composer/ComposerContext';
import { useEventContextLoading, useIsHost, useRouteEventId } from '@/providers/EventProvider';

// Opens the composer in Announcement mode for ?compose=announcement and for
// in-place requests (an Announcement link tapped on the feed itself). The
// param is replaced away as soon as it is seen and the composer opens only once
// it's gone, so Back never lands on a URL that reopens it, and no server render
// happens. It waits for the role checks, so a guest's link is just dropped, and
// on the feed for the invitation's opening, which would cover it (KAN-349).
export function useAnnouncementComposerTrigger() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { canAnnounce, openAnnouncementComposer } = useComposer();
    const isLoading = useEventContextLoading();
    const isHost = useIsHost();
    const routeEventId = useRouteEventId();
    const vendorRole = useMyVendorRole(isHost ? null : routeEventId);
    const requested = isAnnouncementComposeRequest(searchParams);
    const [pending, setPending] = useState(false);
    const feedClear = useFeedClear(routeEventId);
    const waitsOnFeed = routeEventId !== null && pathname === routes.events.feed(routeEventId) && !feedClear;

    useEffect(() => {
        if (!requested) return;
        replacePageUrl(withoutComposeParam(pathname, searchParams.toString()));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- The trigger param is consumed once; open after it leaves the URL.
        setPending(true);
    }, [pathname, requested, searchParams]);

    useEffect(() => {
        if (!pending || requested || isLoading || vendorRole.isLoading || waitsOnFeed) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Opens only once the trigger param is gone.
        setPending(false);
        if (canAnnounce) openAnnouncementComposer();
    }, [canAnnounce, isLoading, openAnnouncementComposer, pending, requested, vendorRole.isLoading, waitsOnFeed]);

    useEffect(() => subscribeAnnouncementComposerRequests(openAnnouncementComposer), [openAnnouncementComposer]);
}
