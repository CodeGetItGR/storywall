import { useSyncExternalStore } from 'react';

import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { curtainMayPlay } from '@/lib/designs/curtainRules';
import { curtainLeaving, curtainSeen, serverCurtainSeen, subscribeCurtainSeen } from '@/lib/designs/curtainSeen';
import { hasDesignCurtain } from '@/lib/designs/savedDesign';
import { useEventContextLoading } from '@/providers/EventProvider';

const never = () => false;

// Whether the invitation's curtain is still to come, stands there or is on its way out (useDesignCurtain). Known before its
// code is here, so nothing the page opens by itself comes up behind it.
export function useCurtainInFront(design: FeedTopDesign | null, isLinked: boolean): boolean {
    const id = design?.event.id ?? '';
    const still = useMediaQuery('(prefers-reduced-motion: reduce)');
    // Until the viewer's role is here, a host could be anybody.
    const isRoleLoading = useEventContextLoading();
    const seen = useSyncExternalStore(subscribeCurtainSeen, () => curtainSeen(id), serverCurtainSeen);
    const isLeaving = useSyncExternalStore(subscribeCurtainSeen, () => curtainLeaving(id), never);
    if (!design) return false;
    return isLeaving || (curtainMayPlay({ design, hasCurtain: hasDesignCurtain(design), still, isLinked }) && (isRoleLoading || seen !== true));
}
