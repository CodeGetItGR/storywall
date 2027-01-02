import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RefCallback } from 'react';

import { NotificationRow } from '@/components/notifications/NotificationRow';
import { NotificationListSkeleton } from '@/components/notifications/NotificationsSkeletons';
import type { NotificationResponseDto } from '@/lib/api/types';

function NotificationsSection({ title, notifications }: { title: string; notifications: NotificationResponseDto[] }) {
    if (notifications.length === 0) return null;

    return (
        <section>
            <p className="px-4 pt-5 pb-2 text-xs font-bold tracking-wide text-ink-muted uppercase">{title}</p>
            {notifications.map((notification) => (
                <NotificationRow key={notification.id} notification={notification} />
            ))}
        </section>
    );
}

function NotificationsEmpty() {
    const t = useTranslations('NotificationsPage.emptyState');

    return (
        <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted">
                <Bell className="h-7 w-7 text-ink-faint" />
            </div>
            <p className="text-sm font-medium text-ink-muted">{t('title')}</p>
            <p className="mt-1 text-xs text-ink-faint">{t('description')}</p>
        </div>
    );
}

type NotificationsListProps = {
    unread: NotificationResponseDto[];
    earlier: NotificationResponseDto[];
    hasMore: boolean;
    isLoadingMore: boolean;
    loadMoreRef: RefCallback<HTMLDivElement>;
};

export function NotificationsList({ unread, earlier, hasMore, isLoadingMore, loadMoreRef }: NotificationsListProps) {
    const t = useTranslations('NotificationsPage');
    const isEmpty = unread.length === 0 && earlier.length === 0;

    if (isEmpty && !hasMore) return <NotificationsEmpty />;

    return (
        <div>
            {/* New */}
            <NotificationsSection title={t('sections.new')} notifications={unread} />

            {/* Earlier */}
            <NotificationsSection title={t('sections.earlier')} notifications={earlier} />

            {/* Load more: above the skeleton, so it stays in view while older pages are searched */}
            <div ref={loadMoreRef} className="h-1" />
            {isEmpty && <NotificationListSkeleton />}
            {!isEmpty && isLoadingMore && <p className="py-4 text-center text-sm text-ink-muted">{t('loadingMore')}</p>}
        </div>
    );
}
