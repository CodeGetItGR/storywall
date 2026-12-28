import { useCallback, useState, useSyncExternalStore } from 'react';

import { useBehindOpening } from '@/hooks/useBehindOpening';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { eventDayHasPassed } from '@/lib/designs/curtainRules';
import { curtainSeen, markCurtainSeen, serverCurtainSeen, subscribeCurtainSeen } from '@/lib/designs/curtainSeen';
import { useEventContextLoading } from '@/providers/EventProvider';

type CurtainInput = {
    design: Pick<FeedTopDesign, 'event' | 'asHost' | 'isPreview'>;
    // The design has one.
    hasCurtain: boolean;
    still: boolean;
    // What this device remembers the event by: the signed-out page draws it with an id of its own.
    seenAs?: string | null;
    // The guest came by a link to one part of the page.
    isLinked?: boolean;
};

// The curtain in front of an invitation: for guests, once on each device, up to the event's day. Not for hosts, in a preview,
// with movement off or for who came by a link to one part of the page.
export function useDesignCurtain({ design, hasCurtain, still, seenAs, isLinked = false }: CurtainInput) {
    const { event, asHost, isPreview } = design;
    const id = seenAs ?? event.id;
    // Until the viewer's role is here, a host could be anybody.
    const isRoleLoading = useEventContextLoading();
    const seen = useSyncExternalStore(subscribeCurtainSeen, () => curtainSeen(id), serverCurtainSeen);
    const mayPlay = hasCurtain && !asHost && !isPreview && !still && !isLinked && !eventDayHasPassed(event);
    const plays = mayPlay && !isRoleLoading && seen === false;
    // Held from here on: the tap marks it as seen while it is still on its way out.
    const [began, setBegan] = useState(false);
    if (plays && !began) setBegan(true);
    const { page, isWaiting, isOver, open, end } = useBehindOpening(began);
    const openOnce = useCallback(() => {
        markCurtainSeen(id);
        open();
    }, [id, open]);
    // While it isn't known yet, nothing on the page appears: it would do so again behind the curtain.
    const isUndecided = !began && mayPlay && (isRoleLoading || seen === undefined);
    return { page, isWaiting: isWaiting || isUndecided, isOver, open: openOnce, end };
}
