'use client';

import { useMemo } from 'react';

import { useAdminInvitationTheme } from '@/hooks/useAdminInvitationThemes';
import { readThemeFeed, type ThemeFeed } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';

export type InvitationThemePreviewState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; feed: ThemeFeed };

// One theme on the sample feed as guests would see it, from the admin API, so drafts and hidden themes show too. The
// same sections as its editor opens with.
export function useInvitationThemePreview(themeId: string) {
    const themeQuery = useAdminInvitationTheme(themeId);

    const state = useMemo<InvitationThemePreviewState>(() => {
        if (themeQuery.error) return { status: 'failed' };
        if (!themeQuery.data) return { status: 'loading' };
        try {
            return { status: 'ready', feed: readThemeFeed(themeQuery.data, themeFeedStart(themeQuery.data.eventType)) };
        } catch {
            return { status: 'failed' };
        }
    }, [themeQuery.data, themeQuery.error]);

    return { state, name: themeQuery.data?.name ?? null };
}
