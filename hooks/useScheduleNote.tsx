'use client';

import { useMemo } from 'react';

import { ScheduleLockNote } from '@/components/saveMyDate/editor/ScheduleLockNote';
import type { EventFieldLink } from '@/lib/invitation/eventData';
import { type InvitationEventData, lacksSessions } from '@/lib/invitation/eventLinks';
import type { ScheduleNoter } from '@/lib/invitation/render';

// The note a host's schedule draws under its rows while the event has no session, with the link to the event's
// schedule (KAN-326). None while the event is loading, and none for guests: they pass no event.
export function useScheduleNote(event: InvitationEventData | null, href: EventFieldLink | undefined): ScheduleNoter | undefined {
    return useMemo(() => {
        if (!lacksSessions(event)) return undefined;
        return function scheduleNote() {
            return <ScheduleLockNote href={href} />;
        };
    }, [event, href]);
}
