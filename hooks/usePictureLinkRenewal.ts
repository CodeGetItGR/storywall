'use client';

import { usePresignedUrlRefreshMs } from '@/hooks/useAppConfig';

// Query options that keep an open page's presigned picture links working: read again once per signing window, and when the
// visitor comes back to a tab or a phone that slept through it, where the timer doesn't run.
export function usePictureLinkRenewal() {
    return { refetchInterval: usePresignedUrlRefreshMs(), refetchOnWindowFocus: true };
}
