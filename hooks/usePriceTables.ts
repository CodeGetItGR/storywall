'use client';

import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminKeys } from '@/hooks/useAdmin';
import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { PriceTableCopyRequestDto, PriceTableRequestDto, PriceTableResponseDto, PriceTableReviewDto } from '@/lib/api/types';

function priceTableQuery(eventTypeKey: string) {
    return {
        queryKey: adminKeys.priceTable(eventTypeKey),
        queryFn: () => api.get<PriceTableResponseDto>(endpoints.admin.priceTables.byEventType(eventTypeKey)),
        // Its version is sent back with every change, so it is read again each time it is opened.
        staleTime: 0,
    };
}

// GET /api/admin/price-tables/{eventType}. A server without price tables answers 404.
export function usePriceTable(eventTypeKey: string) {
    return useQuery(priceTableQuery(eventTypeKey));
}

// The table as it is on the server now, past any cached one.
export function readPriceTable(queryClient: QueryClient, eventTypeKey: string): Promise<PriceTableResponseDto> {
    return queryClient.fetchQuery(priceTableQuery(eventTypeKey));
}

// A saved table makes, changes and hides plans, so the plan list and the public plans are read again.
function useShowSavedTables() {
    const queryClient = useQueryClient();
    const refreshPlans = useRefreshPlans();

    return (tables: PriceTableResponseDto[]) => {
        for (const table of tables) queryClient.setQueryData(adminKeys.priceTable(table.eventType), table);
        refreshPlans();
    };
}

// POST .../review: what a save would do. Writes nothing.
export function useReviewPriceTable(eventTypeKey: string) {
    return useMutation({
        mutationFn: (request: PriceTableRequestDto) => api.post<PriceTableReviewDto>(endpoints.admin.priceTables.review(eventTypeKey), request),
    });
}

export function useSavePriceTable(eventTypeKey: string) {
    const showSaved = useShowSavedTables();
    return useMutation({
        mutationFn: (request: PriceTableRequestDto) => api.put<PriceTableResponseDto>(endpoints.admin.priceTables.byEventType(eventTypeKey), request),
        onSuccess: (table) => showSaved([table]),
    });
}

export function useReviewPriceTableCopy(eventTypeKey: string) {
    return useMutation({
        mutationFn: (request: PriceTableCopyRequestDto) =>
            api.post<PriceTableReviewDto[]>(endpoints.admin.priceTables.copyReview(eventTypeKey), request),
    });
}

export function useCopyPriceTable(eventTypeKey: string) {
    const showSaved = useShowSavedTables();
    return useMutation({
        mutationFn: (request: PriceTableCopyRequestDto) => api.post<PriceTableResponseDto[]>(endpoints.admin.priceTables.copy(eventTypeKey), request),
        onSuccess: showSaved,
    });
}

export function useRestoreOldPlans(eventTypeKey: string) {
    const showSaved = useShowSavedTables();
    return useMutation({
        mutationFn: (version: string) => api.post<PriceTableResponseDto>(endpoints.admin.priceTables.restoreOldPlans(eventTypeKey), { version }),
        onSuccess: (table) => showSaved([table]),
    });
}
