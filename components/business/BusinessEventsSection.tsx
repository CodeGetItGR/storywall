'use client';

import { CalendarDays } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BusinessEmptyState } from '@/components/business/BusinessEmptyState';
import { BusinessEventRow } from '@/components/business/BusinessEventRow';
import { BusinessHeading } from '@/components/business/BusinessHeading';
import { Button } from '@/components/ui/button';
import { VendorRowsSkeleton } from '@/components/vendors/VendorsSkeletons';
import type { BusinessEventDto, PartnerRole } from '@/lib/api/types';

// The vendor's events, newest first, ten at a time.
export function BusinessEventsSection({
    events,
    businessType,
    isLoading,
    loadFailed,
    hasMore,
    isLoadingMore,
    onLoadMoreAction,
    onRetryAction,
}: {
    events: BusinessEventDto[];
    businessType: PartnerRole | null;
    isLoading: boolean;
    loadFailed: boolean;
    hasMore: boolean;
    isLoadingMore: boolean;
    onLoadMoreAction: () => void;
    onRetryAction: () => void;
}) {
    const t = useTranslations('BusinessPage.events');

    return (
        <section aria-labelledby="business-events-title" aria-busy={isLoading || undefined} className="flex flex-col gap-2">
            {/* Heading */}
            <BusinessHeading id="business-events-title">{t('title')}</BusinessHeading>

            {isLoading ? (
                <VendorRowsSkeleton />
            ) : loadFailed ? (
                /* Failed */
                <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-ink-muted">{t('loadFailed')}</p>
                    <Button type="button" variant="outline" size="sm" onClick={onRetryAction} className="rounded-full">
                        {t('retry')}
                    </Button>
                </div>
            ) : events.length === 0 ? (
                /* Empty */
                <BusinessEmptyState icon={CalendarDays} title={t('emptyTitle')} body={t('emptyBody')} />
            ) : (
                <>
                    {/* Rows */}
                    <ul className="flex flex-col">
                        {events.map((event) => (
                            <BusinessEventRow key={event.eventId} event={event} businessType={businessType} />
                        ))}
                    </ul>

                    {/* More */}
                    {hasMore && (
                        <Button type="button" variant="outline" onClick={onLoadMoreAction} disabled={isLoadingMore} className="self-start rounded-full">
                            {t('more')}
                        </Button>
                    )}
                </>
            )}
        </section>
    );
}
