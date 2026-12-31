import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query';

import { endpoints } from '@/lib/api/endpoints';
import { prefetchMyEventDetails } from '@/lib/api/prefetchMyEvents';
import { serverGet } from '@/lib/api/serverFetch';
import { prefetchAccessToken, resolveServerEventContext } from '@/lib/auth/serverEventContext';
import { unfinishedInvitationKeys } from '@/lib/invitationTrial/queryKeys';
import type { InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';
import { makeQueryClient } from '@/lib/queryClient';
import { showsTryDesign } from '@/lib/tryDesignRelease';

import HomePage from './PageClient';

async function prefetchUnfinishedInvitations(queryClient: QueryClient) {
    const accessToken = await prefetchAccessToken();
    if (!accessToken) return;
    try {
        queryClient.setQueryData(
            unfinishedInvitationKeys.list,
            await serverGet<InvitationTrialSummaryDto[]>(endpoints.invitationTrials.root, accessToken),
        );
    } catch {
        // The client asks for them.
    }
}

// Prefetches the user's memberships and every membership's event detail —
// HomeContent needs the full set (not just the first 2) to rank them by
// start date before slicing to the recent-events preview.
export default async function Page() {
    const queryClient = makeQueryClient();
    const showsUnfinished = showsTryDesign();
    const [context] = await Promise.all([resolveServerEventContext(), showsUnfinished && prefetchUnfinishedInvitations(queryClient)]);

    if (context) {
        await prefetchMyEventDetails(queryClient, context);
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <HomePage showsUnfinished={showsUnfinished} />
        </HydrationBoundary>
    );
}
