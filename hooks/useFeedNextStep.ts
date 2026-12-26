'use client';

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';

import { useAddToCalendar } from '@/hooks/useAddToCalendar';
import { useInviteShare } from '@/hooks/useInviteShare';
import { useMyWishes } from '@/hooks/useWishbook';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { JourneyPhase } from '@/lib/eventJourney';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import type { FeedBarMain } from '@/lib/feedBar';
import { feedNextStep } from '@/lib/feedPhase';
import { routes } from '@/lib/routes';
import { useComposer } from '@/providers/ComposerProvider';

type NextStepInput = { event: EventDetailResponseDto; phase: JourneyPhase | null; isHost: boolean; rsvpPending: boolean };

// The phone bar's main button (KAN-320): the guest's next step and what a tap does. Also returns Add to calendar's
// sheet state, which the page draws.
export function useFeedNextStep({ event, phase, isHost, rsvpPending }: NextStepInput) {
    const { canComposePost, openPostImagePicker } = useComposer();
    const inviteShare = useInviteShare();
    const calendar = useAddToCalendar(event.id, event);
    // Hosts read the wishbook, guests write in it, on a live event (the wishbook page's rule).
    const canWish = isModuleAvailable(event.modules, 'wishbook') && event.status === 'ACTIVE' && !isHost;
    const myWishes = useMyWishes(phase === 'after' && canWish ? event.id : null);
    const hasWished = (myWishes.data?.pages[0]?.page.totalElements ?? 0) > 0;
    // The handlers change every render; the bar gets stable ones that call the latest.
    const latest = useRef({ openSheet: calendar.openSheet, share: inviteShare.share, openPostImagePicker });
    useLayoutEffect(() => {
        latest.current = { openSheet: calendar.openSheet, share: inviteShare.share, openPostImagePicker };
    });
    const openSheet = useCallback(() => latest.current.openSheet(), []);
    const share = useCallback(() => latest.current.share(), []);
    const pickPhoto = useCallback(() => latest.current.openPostImagePicker(), []);

    const main = useMemo((): FeedBarMain | null => {
        if (phase === null) return null;
        const step = feedNextStep({
            phase,
            isHost,
            rsvpPending,
            hasWished,
            can: { calendar: calendar.available, photo: canComposePost, wish: canWish, share: isHost && inviteShare.available },
        });
        switch (step) {
            case 'rsvp':
                return { step, href: routes.events.tools.rsvp(event.id), run: null };
            case 'wish':
                return { step, href: routes.events.tools.wishbook(event.id), run: null };
            case 'calendar':
                return { step, href: null, run: openSheet };
            case 'photo':
                return { step, href: null, run: pickPhoto };
            case 'share':
                return { step, href: null, run: share };
            default:
                return null;
        }
    }, [calendar.available, canComposePost, canWish, event.id, hasWished, inviteShare.available, isHost, openSheet, phase, pickPhoto, rsvpPending, share]);

    return { main, calendar };
}
