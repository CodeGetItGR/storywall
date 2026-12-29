'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';

import { useEvent } from '@/hooks/useEvent';
import { ApiError } from '@/lib/api/client';
import { isGoneError } from '@/lib/api/errors';
import { routes } from '@/lib/routes';

type EventPageLoadStatus = 'loading' | 'missing' | 'failed' | 'ready';

// The event a page is about, and how its load went. Only an event that isn't there for this viewer opens the not-found
// page. A load that failed for now can be tried again, and with nobody signed in the sign-in page is on its way.
export function useEventPageLoad(eventId: string) {
    const router = useRouter();
    const { data: event, error, refetch } = useEvent(eventId);
    // An event already on screen stays through a refused refresh; only its removal (404) takes it away.
    const missing = event ? error instanceof ApiError && error.status === 404 : isGoneError(error);

    useEffect(() => {
        if (missing) router.replace(routes.eventNotFound);
    }, [missing, router]);

    const retry = useCallback(() => void refetch(), [refetch]);
    const status: EventPageLoadStatus = missing ? 'missing' : event ? 'ready' : error ? 'failed' : 'loading';

    return { event, error, status, retry };
}
