'use client';

import { useEffect } from 'react';

import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import { sendInvitationVisit } from '@/lib/invitationVisits';

// Counts a guest seeing the invitation: by the join link's token, or by the event for a signed-in member. null: nothing
// to count, as for a host or before the page knows who is looking. Never in the demo.
export function useInvitationVisit(seen: { token: string } | { eventId: string } | null) {
    const isDemo = useIsDemoRoute();
    const token = seen && 'token' in seen && !isDemo ? seen.token : null;
    const eventId = seen && 'eventId' in seen && !isDemo ? seen.eventId : null;

    useEffect(() => {
        if (token) sendInvitationVisit({ token });
        else if (eventId) sendInvitationVisit({ eventId });
    }, [token, eventId]);
}
