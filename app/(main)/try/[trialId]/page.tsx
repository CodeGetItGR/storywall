import { prefetchTryDesign } from '@/lib/invitationTrial/serverPrefetch';
import { PageHydrationBoundary } from '@/providers/PageHydrationBoundary';

// /try/{id}: a started invitation, which the layout draws.
export default async function Page() {
    return <PageHydrationBoundary state={await prefetchTryDesign(null)}>{null}</PageHydrationBoundary>;
}
