'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';

import { feedLayoutKeys, fetchFeedLayout } from '@/hooks/useFeedLayout';
import { demoInvitationResolution, demoPublicFeed } from '@/lib/demo/demoInvitation';
import { demoGuestPagePathForEvent } from '@/lib/demo/demoRouting';
import { useActiveEvent } from '@/providers/EventProvider';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// The demo's stand-in for usePublicFeedPage: the join link's feed, built from the demo's own event and layout. Null while
// it loads, and for an event without a designed invitation, whose guests get the page of its code instead.
export function useDemoGuestInvitation() {
    const router = useRouter();
    const event = useActiveEvent();
    const hasInvitation = useFeedEditorEnabled();
    const invitePath = event ? demoGuestPagePathForEvent(event.id, 'invite') : null;
    const { data: layout } = useQuery({
        queryKey: feedLayoutKeys.detail(event?.id ?? ''),
        queryFn: () => fetchFeedLayout(event?.id ?? ''),
        enabled: Boolean(event) && hasInvitation,
    });
    const elsewhere = !hasInvitation || layout === null ? invitePath : null;

    useEffect(() => {
        if (elsewhere) router.replace(elsewhere);
    }, [elsewhere, router]);

    return useMemo(() => {
        if (!event || !invitePath || !layout || !hasInvitation) return null;
        return {
            token: event.id,
            feed: demoPublicFeed(event, layout),
            resolution: demoInvitationResolution(event),
            inviteToken: null,
            demoJoinHref: invitePath,
        };
    }, [event, hasInvitation, invitePath, layout]);
}
