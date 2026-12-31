'use client';

import { useTranslations } from 'next-intl';

import { EventTypePage } from '@/components/admin/eventTypes/EventTypePage';
import { EventTypesList } from '@/components/admin/eventTypes/EventTypesList';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { LoadingState } from '@/components/ui/LoadingState';
import { useEventTypesSection } from '@/hooks/useEventTypesSection';

export function EventTypesSection() {
    const t = useTranslations('AdminPage');
    const { topRef, eventTypes, isLoading, error, retry, view, selected, open } = useEventTypesSection();

    return (
        <div ref={topRef} className="mx-auto max-w-7xl px-4 pt-5 pb-28 text-[15px] sm:px-6 lg:px-8 lg:pt-6">
            {isLoading && <LoadingState label={t('plans.loading')} className="min-h-48" />}
            {error && <LoadError error={error} onRetryAction={retry} />}
            {/* One event type */}
            {selected && <EventTypePage key={selected.eventTypeKey} eventType={selected} tab={view.tab} onOpenAction={open} />}
            {/* The list */}
            {!isLoading && !error && !selected && <EventTypesList eventTypes={eventTypes} onOpenAction={open} />}
        </div>
    );
}
