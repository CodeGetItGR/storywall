import { dehydrate, HydrationBoundary } from '@tanstack/react-query';

import { DesignPage } from '@/components/admin/saveMyDate/designs/DesignPage';
import { adminDesignKeys } from '@/hooks/useAdminDesign';
import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import type { AdminDesignVersionsDto } from '@/lib/adminDesigns';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { endpoints } from '@/lib/api/endpoints';
import { serverGet } from '@/lib/api/serverFetch';
import { prefetchAccessToken } from '@/lib/auth/serverEventContext';
import { makeQueryClient } from '@/lib/queryClient';

// Prefetches the design and its versions. Which version is drawn is only known from them, so the browser asks for that one.
export default async function SaveMyDateDesignPage({ params }: { params: Promise<{ designId: string }> }) {
    const [{ designId }, accessToken] = await Promise.all([params, prefetchAccessToken()]);
    const queryClient = makeQueryClient();

    if (accessToken) {
        try {
            const [design, versions] = await Promise.all([
                serverGet<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.byId(designId), accessToken),
                serverGet<AdminDesignVersionsDto>(endpoints.admin.invitationThemes.versions(designId), accessToken),
            ]);
            queryClient.setQueryData(adminInvitationThemeKeys.detail(designId), design);
            queryClient.setQueryData(adminDesignKeys.versions(designId), versions);
        } catch {
            // Best-effort: not an admin, no such design, or Spring is down. The client hooks fetch as usual.
        }
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <DesignPage designId={designId} />
        </HydrationBoundary>
    );
}
