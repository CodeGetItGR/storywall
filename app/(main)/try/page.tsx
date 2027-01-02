import { prefetchTryDesign } from '@/lib/invitationTrial/serverPrefetch';
import { TRY_DESIGN_PARAM } from '@/lib/tryDesignAddress';
import { PageHydrationBoundary } from '@/providers/PageHydrationBoundary';

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// /try?design={slug}: starts an invitation, or goes on with this browser's unfinished one. The layout draws it.
export default async function Page({ searchParams }: PageProps) {
    const design = (await searchParams)[TRY_DESIGN_PARAM];

    return <PageHydrationBoundary state={await prefetchTryDesign(typeof design === 'string' ? design : null)}>{null}</PageHydrationBoundary>;
}
