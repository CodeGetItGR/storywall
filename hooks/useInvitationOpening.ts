'use client';

import * as Sentry from '@sentry/nextjs';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { SECTION_PARAM } from '@/hooks/useFeedSectionJump';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import { POST_PARAM } from '@/hooks/usePostModal';
import { useReadyOpening } from '@/hooks/useReadyOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { reportCrash } from '@/lib/betaFeedback/crashReporter';
import { focusOnce } from '@/lib/focusOnce';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingLook, type OpeningLookSource } from '@/lib/openings/openingLook';
import { decideOpening, eventDayHasPassed } from '@/lib/openings/openingRules';
import { type OpeningId, openingOf } from '@/lib/openings/openings';
import { markOpeningSeen, openingSeen, serverOpeningSeen, subscribeOpeningSeen } from '@/lib/openings/seenStore';

// An opening that isn't ready by then is left out, so it never stands between a guest and the invitation.
export const OPENING_WAIT_MS = 2000;

export type ShownOpening = { id: OpeningId; Component: OpeningComponent; look: OpeningLook };

// Read outside the opening's error boundary: a look that can't be read leaves the opening out, not the page.
export function lookOrNull(source: OpeningLookSource): OpeningLook | null {
    try {
        return openingLook(source);
    } catch (error) {
        reportCrash(error);
        Sentry.captureException(error);
        return null;
    }
}

type InvitationOpeningInput = {
    event: Pick<EventDetailResponseDto, 'id' | 'createdAt' | 'schedule' | 'sessions'>;
    // What this device remembers it by: the event's real id, which the signed-out page has apart from its own.
    seenId?: string | null;
    top: Pick<FeedTopView, 'opening'> & OpeningLookSource;
    // The page shows the Invitation and nobody is editing it.
    invitation: boolean;
    isHost: boolean;
    // The viewer's role and the saved layout have loaded.
    settled: boolean;
};

// The opening of an invitation: whether it plays on this visit, and playing it again.
export function useInvitationOpening({ event, seenId, top, invitation, isHost, settled }: InvitationOpeningInput) {
    const id = seenId ?? event.id;
    const seen = useSyncExternalStore(subscribeOpeningSeen, () => openingSeen(id), serverOpeningSeen);
    // Read once: the page takes ?section= out of its address as soon as it opens.
    const params = useSearchParams();
    const [linked] = useState(() => params.has(SECTION_PARAM) || params.has(POST_PARAM));
    const isDemo = useIsDemoRoute();
    const opening = openingOf(top.opening, isDemo ? null : event.createdAt);

    // The opening it began with, which plays to its end if the host changes or removes it meanwhile. up: its dialog is on
    // the screen.
    const [run, setRun] = useState<{ id: OpeningId; again: boolean; up: boolean } | null>(null);
    const [leftOut, setLeftOut] = useState(false);
    const decision = decideOpening({
        opening,
        invitation,
        isHost,
        settled,
        seen,
        dayPassed: eventDayHasPassed(event),
        linked: linked || leftOut,
    });
    // Held from here on: the guest's tap marks it seen while it still plays.
    if (decision === 'play' && opening && run === null) setRun({ id: opening, again: false, up: false });

    const leaveOut = () => {
        setLeftOut(true);
        setRun(null);
    };
    // Only with an opening to draw: most visits and most events have none.
    const held = run !== null;
    const { ctx, themeId, backdrop, pageBackground, defaultLook, frame } = top;
    const look = useMemo(
        () => (held ? lookOrNull({ ctx, themeId, backdrop, pageBackground, defaultLook, frame }) : null),
        [held, ctx, themeId, backdrop, pageBackground, defaultLook, frame],
    );
    if (held && !look) leaveOut();
    const Component = useReadyOpening(run?.id ?? null, look, leaveOut);

    // Once a run is held the decision no longer counts.
    const deciding = run === null && decision === 'wait';
    const first = run !== null && !run.again;
    // Until the dialog is there, not only its code: the page under it would show for a moment first.
    const loading = deciding || (run !== null && !run.up);
    const onTooSlow = useEffectEvent(leaveOut);
    useEffect(() => {
        if (!loading) return;
        const timer = setTimeout(() => onTooSlow(), OPENING_WAIT_MS);
        return () => clearTimeout(timer);
    }, [loading]);

    // The invitation, which takes the focus at the end.
    const pageRef = useRef<HTMLDivElement>(null);
    const end = () => {
        // Not again on this visit, even without the tap that marks it seen.
        setLeftOut(true);
        setRun(null);
        requestAnimationFrame(() => focusOnce(pageRef.current));
    };
    const markSeen = () => markOpeningSeen(id);
    const markUp = useCallback(() => setRun((current) => (current && !current.up ? { ...current, up: true } : current)), [setRun]);
    const playAgain = () => opening && setRun({ id: opening, again: true, up: false });

    return {
        // The page keeps its loading state.
        waiting: deciding || (first && !run.up),
        // On its way or playing for the first time: the page's own first-visit things wait for it.
        arriving: deciding || first,
        shown: run && Component && look ? ({ id: run.id, Component, look } satisfies ShownOpening) : null,
        // Null where the invitation has none.
        playAgain: invitation && opening ? playAgain : null,
        pageRef,
        markUp,
        markSeen,
        end,
    };
}

// Without the page's ref, which goes straight to its element.
export type InvitationOpeningState = Omit<ReturnType<typeof useInvitationOpening>, 'pageRef'>;
