'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import type { FeedThemeSwitchTarget } from '@/lib/feedThemes';
import { feedThemeTarget } from '@/lib/feedThemeSection';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';

// The Save my date theme an invitation is on, for the look of a section added to it (lib/feedThemeSection.ts). null
// without one, and until it has loaded. The Add sheet's samples (useThemeSampleSections) read the same answer.
export function useFeedThemeTarget(slug: string | null): FeedThemeSwitchTarget | null {
    const { data } = useQuery({
        queryKey: invitationThemeKeys.publicTheme(slug ?? ''),
        queryFn: () => fetchInvitationTheme(slug ?? ''),
        enabled: Boolean(slug),
        staleTime: Infinity,
        retry: false,
    });
    return useMemo(() => (slug && data ? feedThemeTarget(data) : null), [data, slug]);
}
