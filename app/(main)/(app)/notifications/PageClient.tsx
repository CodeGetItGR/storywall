'use client';

import { useTranslations } from 'next-intl';

import { NotificationsHeader } from '@/components/notifications/NotificationsHeader';
import { NotificationsList } from '@/components/notifications/NotificationsList';
import { NotificationListSkeleton } from '@/components/notifications/NotificationsSkeletons';
import { PageErrorState } from '@/components/ui/PageErrorState';
import { useNotificationsScreen } from '@/hooks/useNotificationsScreen';

export default function NotificationsPage() {
    const tError = useTranslations('PageErrorState.notifications');
    const screen = useNotificationsScreen();

    if (screen.error) {
        return <PageErrorState title={tError('title')} description={tError('description')} onRetryAction={screen.refetch} error={screen.error} />;
    }

    return (
        <div className="mx-auto max-w-2xl pb-8">
            {/* Header */}
            <NotificationsHeader
                unreadCount={screen.unreadCount}
                filter={screen.filter}
                isMarkingAllRead={screen.isMarkingAllRead}
                onFilterChange={screen.setFilter}
                onMarkAllRead={screen.markAllRead}
            />

            {/* List */}
            {screen.isLoading ? (
                <NotificationListSkeleton />
            ) : (
                <NotificationsList
                    unread={screen.unread}
                    earlier={screen.earlier}
                    hasMore={screen.hasMore}
                    isLoadingMore={screen.isLoadingMore}
                    loadMoreRef={screen.loadMoreRef}
                />
            )}
        </div>
    );
}
