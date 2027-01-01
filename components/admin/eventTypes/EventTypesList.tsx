'use client';

import { useTranslations } from 'next-intl';

import { EventTypesTable } from '@/components/admin/eventTypes/EventTypesTable';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { SharedPricesDrawer } from '@/components/admin/eventTypes/shared/SharedPricesDrawer';
import { SharedPricesRail } from '@/components/admin/eventTypes/shared/SharedPricesRail';
import { PriceTableRestoreModal } from '@/components/admin/priceTable/PriceTableRestoreModal';
import { useEventTypesList } from '@/hooks/useEventTypesList';
import type { EventTypesView } from '@/lib/adminEventTypesRouting';
import type { PlatformEventTypeResponseDto } from '@/lib/api/types';

export function EventTypesList({
    eventTypes,
    onOpenAction,
}: {
    eventTypes: PlatformEventTypeResponseDto[];
    onOpenAction: (view: EventTypesView) => void;
}) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const list = useEventTypesList(eventTypes);

    return (
        <>
            {/* Header */}
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{t('title')}</h1>
            {list.error && <LoadError error={list.error} onRetryAction={list.retry} />}

            {/* Two columns once the space beside the menu fits the whole table */}
            <div className="@container mt-6">
                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 @6xl:grid-cols-[minmax(0,1fr)_280px]">
                    {/* By event type */}
                    <section>
                        <h2 className="font-bold text-ink">{t('byType')}</h2>
                        <p className="mt-0.5 mb-3 text-[13.5px] text-ink-muted">{t('byTypeHint')}</p>
                        <EventTypesTable rows={list.rows} onOpenAction={onOpenAction} onRestoreAction={list.askRestore} />
                    </section>
                    {/* Same for every event */}
                    {list.settings && <SharedPricesRail prices={list.settings.prices} onEditAction={list.drawer.open} />}
                </div>
            </div>

            {/* Editing a shared number */}
            {list.settings && list.drawer.opened && (
                <SharedPricesDrawer
                    key={list.drawer.opened.id}
                    open={list.drawer.isOpen}
                    block={list.drawer.opened.subject}
                    settings={list.settings}
                    tables={list.rows.flatMap(({ table }) => (table?.status === 'ON_SALE' ? [table] : []))}
                    onCloseAction={list.drawer.close}
                    onClosedAction={list.drawer.drop}
                />
            )}
            {/* Going back to the old plans */}
            {list.restoring && <PriceTableRestoreModal open={list.isRestoreOpen} table={list.restoring} onCloseAction={list.closeRestore} />}
        </>
    );
}
