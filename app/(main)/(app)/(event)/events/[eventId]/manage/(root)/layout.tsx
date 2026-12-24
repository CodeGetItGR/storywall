import { dehydrate } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { qrLinkKeys } from '@/hooks/useQrLinks';
import { endpoints } from '@/lib/api/endpoints';
import { normalizeList } from '@/lib/api/pagination';
import { serverGet, serverGetOrNull } from '@/lib/api/serverFetch';
import type { EventGiftAccountResponseDto, FeedLayoutDto, QrLinkResponseDto } from '@/lib/api/types';
import { resolveServerEventContext, resolveServerEventDetail } from '@/lib/auth/serverEventContext';
import { isLiveLiteEvent } from '@/lib/eventCapabilities';
import { isEventDeleted, readableModuleKeys } from '@/lib/eventLifecycle';
import { showsFeedEditor } from '@/lib/feedEditorRelease';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { giftAccountKeys } from '@/lib/giftAccount';
import { makeQueryClient } from '@/lib/queryClient';
import { PageHydrationBoundary } from '@/providers/PageHydrationBoundary';

type LayoutProps = { children: ReactNode; params: Promise<{ eventId: string }> };

// The phone bar and its menu (MobileTabBar, above every page and mounted on desktop too) read the gift account, the
// share links and the feed layout, as the Overview and the Theme section do. The page streams in behind loading.tsx,
// after the bar has already asked for them, so they are seeded here: a layout arrives with the bar.
// Each mirrors its reader's gate: a readable wishlist (useGiftAccount), a live event (useInviteShare), and the feed
// editor on an event whose bar has a feed (useEventPageBar). A null gift account or layout (404) means none was saved.
// Each seeds on its own; a failure leaves it to the client.
export default async function ManageLayout({ children, params }: LayoutProps) {
    const { eventId } = await params;
    const queryClient = makeQueryClient();
    const [context, event] = await Promise.all([resolveServerEventContext(eventId), resolveServerEventDetail(eventId)]);

    if (context?.isHost && event && event.status !== 'DRAFT' && !event.suspended && !isEventDeleted(event)) {
        const { accessToken } = context;
        const [giftAccount, qrLinks, feedLayout] = await Promise.all([
            readableModuleKeys(event).has('wishlist')
                ? serverGetOrNull<EventGiftAccountResponseDto>(endpoints.events.giftAccount(eventId), accessToken).catch(() => undefined)
                : undefined,
            serverGet<QrLinkResponseDto[]>(endpoints.events.qrLinks(eventId), accessToken).catch(() => null),
            showsFeedEditor() && !isLiveLiteEvent(event)
                ? serverGetOrNull<FeedLayoutDto>(endpoints.events.feedLayout(eventId), accessToken).catch(() => undefined)
                : undefined,
        ]);
        if (giftAccount !== undefined) queryClient.setQueryData(giftAccountKeys.event(eventId), giftAccount);
        if (qrLinks) queryClient.setQueryData(qrLinkKeys.list(eventId), normalizeList(qrLinks).items);
        if (feedLayout !== undefined) queryClient.setQueryData(feedLayoutKeys.detail(eventId), feedLayout);
    }

    return <PageHydrationBoundary state={dehydrate(queryClient)}>{children}</PageHydrationBoundary>;
}
