'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { liteDownloadSnapshot, publishLiteDownload, serverLiteDownloadSnapshot, subscribeLiteDownload } from '@/lib/liteDownload';

// The lite home page's download handler, for the phone bar's ☰. undefined takes it away.
export function usePublishLiteDownload(eventId: string | null, run: (() => void) | undefined) {
    const download = useMemo(() => (eventId && run ? { eventId, run } : null), [eventId, run]);
    useEffect(() => {
        publishLiteDownload(download);
    }, [download]);
    useEffect(() => () => publishLiteDownload(null), []);
}

// The download published for this event, or null.
export function useLiteDownload(eventId: string | null): (() => void) | null {
    const download = useSyncExternalStore(subscribeLiteDownload, liteDownloadSnapshot, serverLiteDownloadSnapshot);
    return download && download.eventId === eventId ? download.run : null;
}
