'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { usePriceTable } from '@/hooks/usePriceTables';

// The plans an event type had before its prices. `plansUpdatedAt`: when the plan list was last read.
export function useOldPlansPane(eventTypeKey: string, plansUpdatedAt: number) {
    const { data, error, isPending, refetch } = usePriceTable(eventTypeKey);
    const [isRestoreOpen, setIsRestoreOpen] = useState(false);

    // Every change to a plan reads the plan list again, and it can also change which old plans there are.
    const hasTable = data !== undefined;
    const seenPlansAt = useRef(plansUpdatedAt);
    useEffect(() => {
        if (seenPlansAt.current === plansUpdatedAt) return;
        seenPlansAt.current = plansUpdatedAt;
        if (hasTable) void refetch();
    }, [hasTable, plansUpdatedAt, refetch]);

    const openRestore = useCallback(() => setIsRestoreOpen(true), []);
    const closeRestore = useCallback(() => setIsRestoreOpen(false), []);
    const retry = useCallback(() => void refetch(), [refetch]);

    return { table: data ?? null, isLoading: isPending, error: data ? null : error, retry, isRestoreOpen, openRestore, closeRestore };
}
