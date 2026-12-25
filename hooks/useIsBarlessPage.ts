'use client';

import { usePathname } from 'next/navigation';

import { isBarlessRoute } from '@/components/layout/mobile-tab-bar/utils';
import { isEventDeleted } from '@/lib/eventLifecycle';
import { useActiveEvent, useRouteEventId } from '@/providers/EventProvider';

/**
 * Whether the page draws no phone bar, so the app shell keeps no room for one: account pages, checkout, and a draft's
 * own page, which ends in its pay bar. A deleted draft has no pay bar and no Back button, so it keeps the phone bar.
 */
export function useIsBarlessPage(): boolean {
    const pathname = usePathname();
    const activeEvent = useActiveEvent();
    // Outside the event's own pages the active event is only the last one visited.
    const routeEventId = useRouteEventId();
    const isDraftPage = Boolean(routeEventId) && activeEvent?.status === 'DRAFT' && !isEventDeleted(activeEvent);
    return isDraftPage || isBarlessRoute(pathname);
}
