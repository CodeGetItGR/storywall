'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { useModuleReadable } from '@/hooks/useModuleReadable';
import { api, ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventGiftAccountRequestDto, EventGiftAccountResponseDto } from '@/lib/api/types';
import { giftAccountKeys } from '@/lib/giftAccount';

// Only for manage/(root)/page.tsx, until it imports these from lib/ too: through this file they don't work on the server.
export { giftAccountKeys } from '@/lib/giftAccount';

export function useGiftAccount(eventId: string | null) {
    const { isAuthenticated } = useAuth();
    const wishlistReadable = useModuleReadable(eventId, 'wishlist');

    return useQuery({
        queryKey: giftAccountKeys.event(eventId ?? ''),
        queryFn: async () => {
            try {
                return await api.get<EventGiftAccountResponseDto>(endpoints.events.giftAccount(eventId!));
            } catch (error) {
                if (error instanceof ApiError && error.status === 404) return null;
                throw error;
            }
        },
        enabled: Boolean(eventId) && isAuthenticated && wishlistReadable,
    });
}

export function useSaveGiftAccount(eventId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: EventGiftAccountRequestDto) => api.put<EventGiftAccountResponseDto>(endpoints.events.giftAccount(eventId), input),
        onSuccess: (account) => queryClient.setQueryData(giftAccountKeys.event(eventId), account),
    });
}

export function useDeleteGiftAccount(eventId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => api.del<void>(endpoints.events.giftAccount(eventId)),
        onSuccess: () => queryClient.setQueryData(giftAccountKeys.event(eventId), null),
    });
}
