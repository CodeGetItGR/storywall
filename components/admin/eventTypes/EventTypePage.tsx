'use client';

import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EventTypeFacts } from '@/components/admin/eventTypes/EventTypeFacts';
import { EventTypeStatePill } from '@/components/admin/eventTypes/EventTypeStatePill';
import { EventTypeTabs } from '@/components/admin/eventTypes/EventTypeTabs';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { ModulesPanel } from '@/components/admin/eventTypes/modules/ModulesPanel';
import { PricesTab } from '@/components/admin/eventTypes/prices/PricesTab';
import { LoadingState } from '@/components/ui/LoadingState';
import { useLocalizedEventTypeName } from '@/hooks/useLocalizedEventTypeName';
import { usePriceTable } from '@/hooks/usePriceTables';
import type { EventTypesView, EventTypeTab } from '@/lib/adminEventTypesRouting';
import type { PlatformEventTypeResponseDto } from '@/lib/api/types';
import { eventTypeState } from '@/lib/eventTypePrices';

export function EventTypePage({
    eventType,
    tab,
    onOpenAction,
}: {
    eventType: PlatformEventTypeResponseDto;
    tab: EventTypeTab;
    onOpenAction: (view: EventTypesView) => void;
}) {
    const t = useTranslations('AdminPage');
    const name = useLocalizedEventTypeName()(eventType);
    const { data: table, isPending, error, refetch } = usePriceTable(eventType.eventTypeKey);

    function handleBack() {
        onOpenAction({ key: null, tab });
    }

    function handleSelectTab(next: EventTypeTab) {
        onOpenAction({ key: eventType.eventTypeKey, tab: next });
    }

    function handleRetry() {
        void refetch();
    }

    return (
        <>
            {/* Back */}
            <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
            >
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('eventTypesPage.title')}
            </button>

            {/* Header */}
            <header className="mt-1 mb-4 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{name}</h1>
                {table && <EventTypeStatePill state={eventTypeState(eventType, table)} />}
            </header>

            {/* Tabs */}
            <EventTypeTabs tab={tab} onSelectAction={handleSelectTab} />

            {/* The open tab */}
            <div role="tabpanel" id="event-type-panel" aria-labelledby={`event-type-tab-${tab}`} className="space-y-4 pt-4">
                <EventTypeFacts tab={tab} />
                {tab === 'modules' && <ModulesPanel eventTypeKey={eventType.eventTypeKey} />}
                {tab === 'prices' && (
                    <>
                        {isPending && <LoadingState label={t('plans.loading')} className="min-h-48" />}
                        {error && !table && <LoadError error={error} onRetryAction={handleRetry} />}
                        {table && <PricesTab table={table} />}
                    </>
                )}
            </div>
        </>
    );
}
