'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, useMemo } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import { useAdminPlatformEventTypes } from '@/hooks/useAdmin';
import { useLocalizedEventTypeName } from '@/hooks/useLocalizedEventTypeName';
import { usePriceTablesOf } from '@/hooks/usePriceTables';
import type { PriceTableResponseDto } from '@/lib/api/types';

// Fills the fields with the prices of an event type that is on sale. Nothing is saved.
export function StartFromType({ onStartAction }: { onStartAction: (table: PriceTableResponseDto) => void }) {
    const t = useTranslations('AdminPage.eventTypesPage.prices');
    const eventTypeName = useLocalizedEventTypeName();
    const { data: eventTypes } = useAdminPlatformEventTypes();
    const keys = useMemo(() => (eventTypes ?? []).map(({ eventTypeKey }) => eventTypeKey), [eventTypes]);
    const tables = usePriceTablesOf(keys).flatMap(({ data }) => (data?.status === 'ON_SALE' ? [data] : []));
    if (tables.length === 0) return null;

    function handleChange(event: ChangeEvent<HTMLSelectElement>) {
        const table = tables.find(({ eventType }) => eventType === event.target.value);
        if (table) onStartAction(table);
    }

    return (
        <section className="py-4.5">
            <select aria-label={t('startFrom')} value="" onChange={handleChange} className={adminInputClass()}>
                <option value="">{t('startFrom')}</option>
                {tables.map(({ eventType }) => (
                    <option key={eventType} value={eventType}>
                        {eventTypeName(eventTypes!.find(({ eventTypeKey }) => eventTypeKey === eventType)!)}
                    </option>
                ))}
            </select>
        </section>
    );
}
