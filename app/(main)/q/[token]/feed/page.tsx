import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { qrLinkKeys } from '@/hooks/useQrLinks';
import { endpoints } from '@/lib/api/endpoints';
import { serverPublicGet } from '@/lib/api/serverFetch';
import type { QrLinkResolutionDto } from '@/lib/api/types';
import { isFullPageLoad } from '@/lib/auth/serverEventContext';
import { showsFeedEditor } from '@/lib/feedEditorRelease';
import { publicFeedKeys } from '@/lib/publicFeed';
import { fetchPublicFeed } from '@/lib/publicFeed.server';
import { makeQueryClient } from '@/lib/queryClient';
import { qrShareMetadata } from '@/lib/shareMetadata';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import PublicFeedPage from './PageClient';

type PageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    return qrShareMetadata((await params).token);
}

// The join link's feed for a guest with no account (KAN-246), behind FEED_EDITOR_LAUNCHED. An opened link arrives
// with its lookup and its feed, so the page draws at once; either failing is fetched again in the browser.
export default async function Page({ params }: PageProps) {
    if (!showsFeedEditor()) notFound();
    const { token } = await params;
    const queryClient = makeQueryClient();

    if (await isFullPageLoad()) {
        const [resolution, feed] = await Promise.allSettled([
            serverPublicGet<QrLinkResolutionDto>(endpoints.qrLinks.resolve(token)),
            fetchPublicFeed(token),
        ]);
        if (resolution.status === 'fulfilled') queryClient.setQueryData(qrLinkKeys.resolution(token), resolution.value);
        if (feed.status === 'fulfilled') queryClient.setQueryData(publicFeedKeys.view(token), feed.value);
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <FeedEditorFlagProvider enabled>
                <PublicFeedPage params={params} />
            </FeedEditorFlagProvider>
        </HydrationBoundary>
    );
}
