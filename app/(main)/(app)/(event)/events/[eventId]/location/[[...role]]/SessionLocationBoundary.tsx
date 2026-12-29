'use client';

import { useMemo } from 'react';

import { EventLoadError } from '@/components/event/EventLoadError';
import { SessionLocationPageShell } from '@/components/session-location/SessionLocationPageShell';
import { SessionLocationPageSkeleton } from '@/components/session-location/SessionLocationPageSkeleton';
import { useEventPageLoad } from '@/hooks/useEventPageLoad';
import { resolveSessionLocation, type SessionLocationRole } from '@/lib/sessionLocations';

const SESSION_LOCATION_ROLES = new Set<string>(['main', 'secondary']);

function parseSessionLocationRole(role: string | undefined): SessionLocationRole | null {
    return role && SESSION_LOCATION_ROLES.has(role) ? (role as SessionLocationRole) : null;
}

export function SessionLocationBoundary({ eventId, role }: { eventId: string; role: string | undefined }) {
    const { event, error, status, retry } = useEventPageLoad(eventId);
    const locationRole = parseSessionLocationRole(role);
    const location = useMemo(() => (event ? resolveSessionLocation(event, locationRole) : null), [event, locationRole]);

    if (status === 'loading') return <SessionLocationPageSkeleton />;
    if (status === 'failed') return <EventLoadError error={error} onRetryAction={retry} />;
    if (!location || status === 'missing') return null;

    return <SessionLocationPageShell eventId={eventId} location={location} />;
}
