'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';
import { useModuleReadableForSetup } from '@/hooks/useModuleReadableForSetup';
import { api, ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventGiftAccountRequestDto, EventGiftAccountResponseDto } from '@/lib/api/types';
import { giftAccountKeys } from '@/lib/giftAccount';
import { isTrialEvent } from '@/lib/invitationTrial/trialEvent';

export function useGiftAccount(eventId: string | null) {
    const { isAuthenticated } = useAuth();
    const wishlistReadable = useModuleReadableForSetup(eventId, 'wishlist');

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
        enabled: Boolean(eventId) && !isTrialEvent(eventId) && isAuthenticated && wishlistReadable,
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
