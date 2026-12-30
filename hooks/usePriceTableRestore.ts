'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { adminKeys } from '@/hooks/useAdmin';
import { useRestoreOldPlans } from '@/hooks/usePriceTables';
import type { PriceTableResponseDto } from '@/lib/api/types';
import { staleEventTypes } from '@/lib/priceTableText';

export function usePriceTableRestore(table: PriceTableResponseDto, onCloseAction: () => void) {
    const queryClient = useQueryClient();
    const { mutate, reset, error, isPending } = useRestoreOldPlans(table.eventType);

    const close = useCallback(() => {
        reset();
        onCloseAction();
    }, [onCloseAction, reset]);

    const confirm = useCallback(
        () =>
            mutate(table.version, {
                onSuccess: close,
                // The window then lists what the newer table has on sale, to be confirmed again.
                onError: (failure) => {
                    if (staleEventTypes(failure)) void queryClient.invalidateQueries({ queryKey: adminKeys.priceTable(table.eventType) });
                },
            }),
        [close, mutate, queryClient, table.eventType, table.version],
    );

    return { error, isRestoring: isPending, close, confirm };
}
