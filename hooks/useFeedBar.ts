'use client';

import { useEffect, useSyncExternalStore } from 'react';

import { type FeedBar, feedBarSnapshot, publishFeedBar, serverFeedBarSnapshot, subscribeFeedBar } from '@/lib/feedBar';

// The feed page's bar for the tab bar to draw, while the page shows it. null takes it away.
export function usePublishFeedBar(bar: FeedBar | null) {
    useEffect(() => {
        publishFeedBar(bar);
    }, [bar]);
    useEffect(() => () => publishFeedBar(null), []);
}

// The bar published for this event, or null.
export function useFeedBar(eventId: string | null): FeedBar | null {
    const bar = useSyncExternalStore(subscribeFeedBar, feedBarSnapshot, serverFeedBarSnapshot);
    return bar && bar.eventId === eventId ? bar : null;
}
