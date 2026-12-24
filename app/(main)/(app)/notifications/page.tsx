import { dehydrate } from '@tanstack/react-query';

import { endpoints } from '@/lib/api/endpoints';
import type { Page as ApiPage } from '@/lib/api/pagination';
import { serverGet } from '@/lib/api/serverFetch';
import type { NotificationResponseDto, NotificationUnreadCountDto } from '@/lib/api/types';
import { prefetchAccessToken } from '@/lib/auth/serverEventContext';
import { notificationKeys, NOTIFICATIONS_PAGE_SIZE } from '@/lib/notifications';
import { makeQueryClient } from '@/lib/queryClient';
import { PageHydrationBoundary } from '@/providers/PageHydrationBoundary';

import NotificationsPage from './PageClient';

// Prefetches the newest page of the inbox and the unread count. PageHydrationBoundary, because the menu's bell
// already asks for the count above this page.
export default async function Page() {
    const accessToken = await prefetchAccessToken();
    const queryClient = makeQueryClient();

    if (accessToken) {
        await Promise.all([
            serverGet<ApiPage<NotificationResponseDto>>(`${endpoints.notifications.list}?page=0&size=${NOTIFICATIONS_PAGE_SIZE}`, accessToken)
                .then((firstPage) => queryClient.setQueryData(notificationKeys.all, { pages: [firstPage], pageParams: [0] }))
                .catch(() => undefined),
            serverGet<NotificationUnreadCountDto>(endpoints.notifications.unreadCount, accessToken)
                .then((count) => queryClient.setQueryData(notificationKeys.unreadCount, count))
                .catch(() => undefined),
        ]);
    }

    return (
        <PageHydrationBoundary state={dehydrate(queryClient)}>
            <NotificationsPage />
        </PageHydrationBoundary>
    );
}
