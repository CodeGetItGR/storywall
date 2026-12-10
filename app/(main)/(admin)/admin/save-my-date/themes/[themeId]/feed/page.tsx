import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { endpoints } from '@/lib/api/endpoints';
import { serverGet } from '@/lib/api/serverFetch';
import { prefetchAccessToken } from '@/lib/auth/serverEventContext';
import { makeQueryClient } from '@/lib/queryClient';

import ThemeFeedPage from './PageClient';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('InvitationEditor');
    return { title: t('themeMetaTitle') };
}

type PageProps = { params: Promise<{ themeId: string }> };

// An admin's theme on a sample feed, in the hosts' edit mode (KAN-280). The layout checks Save my date shows and the
// shell lets admins only; the theme is prefetched on a full page load.
export default async function Page({ params }: PageProps) {
    const { themeId } = await params;
    const queryClient = makeQueryClient();
    const accessToken = await prefetchAccessToken();

    // True when the theme is in the cache for this page.
    let prefetched = false;
    if (accessToken) {
        try {
            const theme = await serverGet<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.byId(themeId), accessToken);
            queryClient.setQueryData(adminInvitationThemeKeys.detail(themeId), theme);
            prefetched = true;
        } catch {
            // Best-effort: not an admin, or Spring is down. The page loads the theme itself.
        }
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ThemeFeedPage themeId={themeId} prefetched={prefetched} />
        </HydrationBoundary>
    );
}
