import { dehydrate, type DehydratedState } from '@tanstack/react-query';

import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import { appConfigKeys } from '@/hooks/useAppConfig';
import { planTiersByEventTypeKeys } from '@/hooks/usePlanTiersForEventType';
import { endpoints } from '@/lib/api/endpoints';
import { serverPublicConfigGet, serverPublicGet } from '@/lib/api/serverFetch';
import type { AppConfigResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import { fetchPublicTheme } from '@/lib/invitation/serverThemeCatalogue';
import { fetchUploadedFonts } from '@/lib/invitation/serverUploadedFonts';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { makeQueryClient } from '@/lib/queryClient';

// Server-only: the public data a visitor's design opens with. The invitation itself can't be prefetched: the key that opens
// it is only in the visitor's browser, which never sends it with a page.
export async function prefetchTryDesign(design: string | null): Promise<DehydratedState> {
    const queryClient = makeQueryClient();
    const seed = async (load: () => Promise<void>) => {
        try {
            await load();
        } catch {
            // Best-effort: the browser fetches it.
        }
    };

    await Promise.all([
        seed(async () => {
            queryClient.setQueryData(appConfigKeys.all, await serverPublicConfigGet<AppConfigResponseDto>(endpoints.config.get));
        }),
        seed(async () => {
            const fonts = await fetchUploadedFonts();
            // Empty also when they didn't load.
            if (fonts.length > 0) queryClient.setQueryData(adminInvitationThemeKeys.fonts, fonts);
        }),
        seed(async () => {
            const theme = design ? await fetchPublicTheme(design) : null;
            if (!theme) return;
            queryClient.setQueryData(invitationThemeKeys.publicTheme(theme.slug), theme);
            const plans = await serverPublicGet<PlanTierResponseDto[]>(endpoints.planTiers.byEventType(theme.eventType));
            queryClient.setQueryData(planTiersByEventTypeKeys.all(theme.eventType), plans);
        }),
    ]);
    return dehydrate(queryClient);
}
