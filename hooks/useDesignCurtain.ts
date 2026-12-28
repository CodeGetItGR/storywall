import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { useBehindOpening } from '@/hooks/useBehindOpening';
import { type CurtainInput, curtainMayPlay } from '@/lib/designs/curtainRules';
import { curtainSeen, markCurtainSeen, serverCurtainSeen, setCurtainLeaving, subscribeCurtainSeen } from '@/lib/designs/curtainSeen';
import { useEventContextLoading } from '@/providers/EventProvider';

// The curtain in front of an invitation, once on each device for who it is for (curtainMayPlay). seenAs: what this device
// remembers the event by, as the signed-out page draws it with an id of its own.
export function useDesignCurtain({ seenAs, ...input }: CurtainInput & { seenAs?: string | null }) {
    const id = seenAs ?? input.design.event.id;
    // Until the viewer's role is here, a host could be anybody.
    const isRoleLoading = useEventContextLoading();
    const seen = useSyncExternalStore(subscribeCurtainSeen, () => curtainSeen(id), serverCurtainSeen);
    const mayPlay = curtainMayPlay(input);
    const plays = mayPlay && !isRoleLoading && seen === false;
    // Held from here on: the tap marks it as seen while it is still on its way out.
    const [began, setBegan] = useState(false);
    if (plays && !began) setBegan(true);
    const { page, isWaiting, isOver, open, end } = useBehindOpening(began);
    const openOnce = useCallback(() => {
        setCurtainLeaving(id, true);
        markCurtainSeen(id);
        open();
    }, [id, open]);
    const endOnce = useCallback(() => {
        setCurtainLeaving(id, false);
        end();
    }, [id, end]);
    // A guest who leaves the page while it opens
    useEffect(() => () => setCurtainLeaving(id, false), [id]);
    // While it isn't known yet, nothing on the page appears: it would do so again behind the curtain.
    const isUndecided = !began && mayPlay && (isRoleLoading || seen === undefined);
    return { page, isWaiting: isWaiting || isUndecided, isOver, open: openOnce, end: endOnce };
}
