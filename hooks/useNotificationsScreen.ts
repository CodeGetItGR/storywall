'use client';

import { useCallback, useMemo, useState } from 'react';

import { useInfiniteScrollSentinel } from '@/hooks/useInfiniteScrollSentinel';
import { useMarkAllNotificationsRead, useNotifications, useUnreadNotificationCount } from '@/hooks/useNotifications';
import { filterNotifications, type NotificationFilter } from '@/lib/notifications';

// The inbox page: the loaded notifications, narrowed by the chosen filter. The filter only sees
// loaded rows, so the list stays "loading" until a match turns up or every page has been read.
export function useNotificationsScreen() {
    const { data, error, refetch, isLoading, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage } = useNotifications();
    const unreadCountQuery = useUnreadNotificationCount();
    const { mutate: markAll, isPending: isMarkingAllRead } = useMarkAllNotificationsRead();
    const [filter, setFilter] = useState<NotificationFilter>('all');

    const notifications = useMemo(() => data?.pages.flatMap((page) => page.content) ?? [], [data?.pages]);
    const visible = useMemo(() => filterNotifications(notifications, filter), [notifications, filter]);
    const loadMoreRef = useInfiniteScrollSentinel(hasNextPage, fetchNextPage, notifications.length, isFetching);
    const markAllRead = useCallback(() => markAll(), [markAll]);

    return {
        error,
        refetch,
        isLoading,
        filter,
        setFilter,
        unreadCount: unreadCountQuery.data ?? notifications.filter((notification) => !notification.readAt).length,
        unread: visible.filter((notification) => !notification.readAt),
        earlier: visible.filter((notification) => notification.readAt),
        hasMore: hasNextPage,
        isLoadingMore: isFetchingNextPage,
        loadMoreRef,
        markAllRead,
        isMarkingAllRead,
    };
}
