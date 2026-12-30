'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { usePriceTable } from '@/hooks/usePriceTables';
import { ApiError } from '@/lib/api/client';
import type { PriceTableResponseDto } from '@/lib/api/types';

// `id` tells one opening from the next, which can come while the last one still slides away.
type Drawer = { id: number; kind: 'edit' | 'copy'; table: PriceTableResponseDto };

// An event type's price table and what is open on top of it. `plansUpdatedAt`: when the plan list was last read.
export function usePriceTablePane(eventTypeKey: string, plansUpdatedAt: number) {
    const query = usePriceTable(eventTypeKey);
    const { refetch } = query;
    const [drawer, setDrawer] = useState<Drawer | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isRestoreOpen, setIsRestoreOpen] = useState(false);

    // Every change to a plan reads the plan list again, and it can also change the table's old plans and version.
    const hasTable = query.data !== undefined;
    const seenPlansAt = useRef(plansUpdatedAt);
    useEffect(() => {
        if (seenPlansAt.current === plansUpdatedAt) return;
        seenPlansAt.current = plansUpdatedAt;
        if (hasTable) void refetch();
    }, [hasTable, plansUpdatedAt, refetch]);

    // The drawer keeps the table it was opened with; one that changed since is found out by its version.
    const table = query.data ?? null;
    const openDrawer = useCallback(
        (kind: Drawer['kind']) => {
            if (!table) return;
            setDrawer((last) => ({ id: (last?.id ?? 0) + 1, kind, table }));
            setIsDrawerOpen(true);
        },
        [table],
    );
    const openEdit = useCallback(() => openDrawer('edit'), [openDrawer]);
    const openCopy = useCallback(() => openDrawer('copy'), [openDrawer]);
    const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
    const dropDrawer = useCallback(() => setDrawer(null), []);
    const openRestore = useCallback(() => setIsRestoreOpen(true), []);
    const closeRestore = useCallback(() => setIsRestoreOpen(false), []);

    // A server from before price tables: the plans screen stays as it was.
    const isUnsupported = !table && query.error instanceof ApiError && query.error.status === 404;

    return {
        table,
        isLoading: query.isPending,
        error: table || isUnsupported ? null : query.error,
        retry: refetch,
        drawer,
        isDrawerOpen,
        isRestoreOpen,
        openEdit,
        openCopy,
        closeDrawer,
        dropDrawer,
        openRestore,
        closeRestore,
    };
}

export type PriceTablePaneState = ReturnType<typeof usePriceTablePane>;
