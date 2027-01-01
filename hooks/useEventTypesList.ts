'use client';

import { useCallback, useMemo, useState } from 'react';

import { useFreshDrawer } from '@/hooks/useFreshDrawer';
import { usePriceSettings, usePriceTablesOf } from '@/hooks/usePriceTables';
import type { PlatformEventTypeResponseDto, PriceTableResponseDto } from '@/lib/api/types';
import { eventTypePrices, eventTypeState } from '@/lib/eventTypePrices';
import type { SharedPriceBlock } from '@/lib/sharedPriceForm';

// Every event type with its prices, the numbers they share, and what is open on top of the list.
export function useEventTypesList(eventTypes: PlatformEventTypeResponseDto[]) {
    const keys = useMemo(() => eventTypes.map(({ eventTypeKey }) => eventTypeKey), [eventTypes]);
    const tableQueries = usePriceTablesOf(keys);
    const settings = usePriceSettings();
    const drawer = useFreshDrawer<SharedPriceBlock>();
    const [restoring, setRestoring] = useState<PriceTableResponseDto | null>(null);
    const [isRestoreOpen, setIsRestoreOpen] = useState(false);

    const rows = eventTypes.map((eventType, index) => {
        const table = tableQueries[index]?.data ?? null;
        return { eventType, table, state: table && eventTypeState(eventType, table), prices: table && eventTypePrices(table) };
    });
    const failed = [settings, ...tableQueries].find((query) => query.error && !query.data);

    const retry = () => {
        for (const query of [settings, ...tableQueries]) if (query.error) void query.refetch();
    };
    const askRestore = useCallback((table: PriceTableResponseDto) => {
        setRestoring(table);
        setIsRestoreOpen(true);
    }, []);
    const closeRestore = useCallback(() => setIsRestoreOpen(false), []);

    return {
        rows,
        settings: settings.data ?? null,
        error: failed?.error ?? null,
        retry,
        drawer,
        // The newest one, so a table that changed meanwhile is confirmed as it is now.
        restoring: rows.find(({ table }) => table?.eventType === restoring?.eventType)?.table ?? restoring,
        isRestoreOpen,
        askRestore,
        closeRestore,
    };
}

export type EventTypesListState = ReturnType<typeof useEventTypesList>;
export type EventTypeRow = EventTypesListState['rows'][number];
