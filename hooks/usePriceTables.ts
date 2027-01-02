'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminKeys } from '@/hooks/useAdmin';
import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { PriceSettingsDto, PriceSettingsReviewDto, PriceTableRequestDto, PriceTableResponseDto, PriceTableReviewDto } from '@/lib/api/types';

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

// One per event type, in the order given.
export function usePriceTablesOf(eventTypeKeys: string[]) {
    return useQueries({ queries: eventTypeKeys.map(priceTableQuery) });
}

// A review is of one version and one set of prices, and is asked again each time they are typed. The last answer stays on
// screen until the next one.
const REVIEW_OPTIONS = { placeholderData: keepPreviousData, staleTime: 0, gcTime: 0, retry: false, refetchOnWindowFocus: false } as const;

// A saved table makes, changes and hides plans, so the plan list and the public plans are read again.
function useShowSavedTables() {
    const queryClient = useQueryClient();
    const refreshPlans = useRefreshPlans();

    return (tables: PriceTableResponseDto[]) => {
        for (const table of tables) queryClient.setQueryData(adminKeys.priceTable(table.eventType), table);
        refreshPlans();
    };
}

// POST .../review: what a save would do. Writes nothing. `request` null: nothing to ask.
export function usePriceTableReview(eventTypeKey: string, request: PriceTableRequestDto | null) {
    return useQuery({
        queryKey: adminKeys.priceTableReview(eventTypeKey, request),
        queryFn: () => api.post<PriceTableReviewDto>(endpoints.admin.priceTables.review(eventTypeKey), request),
        enabled: request !== null,
        ...REVIEW_OPTIONS,
    });
}

export function useSavePriceTable(eventTypeKey: string) {
    const showSaved = useShowSavedTables();
    return useMutation({
        mutationFn: (request: PriceTableRequestDto) => api.put<PriceTableResponseDto>(endpoints.admin.priceTables.byEventType(eventTypeKey), request),
        onSuccess: (table) => showSaved([table]),
    });
}

export function useRestoreOldPlans(eventTypeKey: string) {
    const showSaved = useShowSavedTables();
    return useMutation({
        mutationFn: (version: string) => api.post<PriceTableResponseDto>(endpoints.admin.priceTables.restoreOldPlans(eventTypeKey), { version }),
        onSuccess: (table) => showSaved([table]),
    });
}

// GET /api/admin/price-settings: the numbers every event type shares.
export function usePriceSettings() {
    return useQuery({
        queryKey: adminKeys.priceSettings,
        queryFn: () => api.get<PriceSettingsDto>(endpoints.admin.priceSettings.current),
        staleTime: 0,
    });
}

export function usePriceSettingsReview(request: PriceSettingsDto | null) {
    return useQuery({
        queryKey: adminKeys.priceSettingsReview(request),
        queryFn: () => api.post<PriceSettingsReviewDto>(endpoints.admin.priceSettings.review, request),
        enabled: request !== null,
        ...REVIEW_OPTIONS,
    });
}

// Prices every event type's packages again, so each table is read again too.
export function useSavePriceSettings() {
    const queryClient = useQueryClient();
    const refreshPlans = useRefreshPlans();
    return useMutation({
        mutationFn: (request: PriceSettingsDto) => api.put<PriceSettingsDto>(endpoints.admin.priceSettings.current, request),
        onSuccess: (settings) => {
            queryClient.setQueryData(adminKeys.priceSettings, settings);
            void queryClient.invalidateQueries({ queryKey: ['admin', 'price-tables'] });
            refreshPlans();
        },
    });
}
