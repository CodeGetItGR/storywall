import { useSyncExternalStore } from 'react';

import type { FeedTopView } from '@/hooks/useFeedTop';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { curtainMayPlay } from '@/lib/designs/curtainRules';
import { curtainLeaving, curtainSeen, serverCurtainSeen, subscribeCurtainSeen } from '@/lib/designs/curtainSeen';
import { hasDesignCurtain } from '@/lib/designs/savedDesign';
import { useEventContextLoading, useIsHost } from '@/providers/EventProvider';

const never = () => false;

// Whether the invitation's curtain is still to come, stands there or is on its way out (useDesignCurtain). Known before its
// code is here, so nothing the page opens by itself comes up behind it.
export function useCurtainInFront(
    event: EventDetailResponseDto,
    { design, isLoading }: Pick<FeedTopView, 'design' | 'isLoading'>,
    isLinked: boolean,
): boolean {
    const still = useMediaQuery('(prefers-reduced-motion: reduce)');
    // Until the viewer's role is here, a host could be anybody.
    const isRoleLoading = useEventContextLoading();
    const isHost = useIsHost();
    const seen = useSyncExternalStore(subscribeCurtainSeen, () => curtainSeen(event.id), serverCurtainSeen);
    const isLeaving = useSyncExternalStore(subscribeCurtainSeen, () => curtainLeaving(event.id), never);
    // Until the saved layout is here, it could bring any design, with a curtain.
    const mayPlay = design
        ? curtainMayPlay({ design, hasCurtain: hasDesignCurtain(design), still, isLinked })
        : curtainMayPlay({ design: { event, asHost: isHost, isPreview: false }, hasCurtain: isLoading, still, isLinked });
    return isLeaving || (mayPlay && (isRoleLoading || seen !== true));
}
