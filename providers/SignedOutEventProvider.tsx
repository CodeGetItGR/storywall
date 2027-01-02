'use client';

import type { ReactNode } from 'react';

import { EventContext, type EventContextValue } from '@/providers/EventProvider';

// The event context of a page a guest opens without being a member (the join link's feed, KAN-246): no memberships,
// no active event, never a host. The feed's shared pieces read it, so they draw as they would for any guest.
const SIGNED_OUT: EventContextValue = {
    memberships: [],
    routeEventId: null,
    activeEvent: null,
    activeMember: null,
    isHost: false,
    isLoading: false,
    contentAccessMode: 'standard',
};

export function SignedOutEventProvider({ children }: { children: ReactNode }) {
    return <EventContext.Provider value={SIGNED_OUT}>{children}</EventContext.Provider>;
}
