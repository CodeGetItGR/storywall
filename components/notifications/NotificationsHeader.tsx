import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback } from 'react';

import { BackButton } from '@/components/ui/BackButton';
import { NOTIFICATION_FILTERS, type NotificationFilter } from '@/lib/notifications';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

type NotificationsHeaderProps = {
    unreadCount: number;
    filter: NotificationFilter;
    isMarkingAllRead: boolean;
    onFilterChange: (filter: NotificationFilter) => void;
    onMarkAllRead: () => void;
};

export function NotificationsHeader({ unreadCount, filter, isMarkingAllRead, onFilterChange, onMarkAllRead }: NotificationsHeaderProps) {
    const t = useTranslations('NotificationsPage');

    const handleFilterClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            const next = event.currentTarget.dataset.filter as NotificationFilter | undefined;
            if (next) onFilterChange(next);
        },
        [onFilterChange],
    );

    return (
        <div className="sticky top-0 z-10 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-sm">
            <BackButton href={routes.home} label={t('back')} className="mb-3" historyBack />

            {/* Title */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-ink">{t('title')}</h1>
                    {unreadCount > 0 && (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white tabular-nums">{unreadCount}</span>
                    )}
                </div>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={onMarkAllRead}
                        disabled={isMarkingAllRead}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                    >
                        {isMarkingAllRead && <Loader2 className="h-3 w-3 animate-spin" />}
                        {t('markAllRead')}
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="mt-3 flex gap-2">
                {NOTIFICATION_FILTERS.map((key) => (
                    <button
                        type="button"
                        key={key}
                        data-filter={key}
                        onClick={handleFilterClick}
                        className={cn(
                            'rounded-full px-3 py-1 text-xs font-semibold transition',
                            filter === key ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink',
                        )}
                    >
                        {t(`filters.${key}`)}
                    </button>
                ))}
            </div>
        </div>
    );
}
