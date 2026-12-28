'use client';

import { useEffect, useSyncExternalStore } from 'react';

import { isFeedClear, reportFeedClear, subscribeFeedClear } from '@/lib/feedClearStore';

const notOnServer = () => false;

export function useFeedClear(eventId: string | null): boolean {
    return useSyncExternalStore(subscribeFeedClear, () => eventId !== null && isFeedClear(eventId), notOnServer);
}

export function useReportFeedClear(eventId: string, clear: boolean): void {
    useEffect(() => (clear ? reportFeedClear(eventId) : undefined), [clear, eventId]);
}
