'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAdminPlatformEventTypes } from '@/hooks/useAdmin';
import { type EventTypesView, formatEventTypesHash, parseEventTypesHash } from '@/lib/adminEventTypesRouting';
import { goToAdminHash } from '@/lib/adminHashNavigation';

function currentView(): EventTypesView {
    return parseEventTypesHash(typeof window === 'undefined' ? '' : window.location.hash);
}

// What the Event types page shows: the list, or one type and its open tab. Both are in the address.
export function useEventTypesSection() {
    const [view, setView] = useState(currentView);
    const { data, isPending, error, refetch } = useAdminPlatformEventTypes();

    useEffect(() => {
        const syncFromHash = () => setView(currentView());
        window.addEventListener('hashchange', syncFromHash);
        return () => window.removeEventListener('hashchange', syncFromHash);
    }, []);

    const eventTypes = useMemo(() => [...(data ?? [])].sort((left, right) => left.sortOrder - right.sortOrder), [data]);
    const open = useCallback((next: EventTypesView) => void goToAdminHash(formatEventTypesHash(next)), []);

    return {
        eventTypes,
        isLoading: isPending,
        error: data ? null : error,
        retry: refetch,
        view,
        // Null for an address with a type that doesn't exist, which shows the list.
        selected: eventTypes.find(({ eventTypeKey }) => eventTypeKey === view.key) ?? null,
        open,
    };
}
