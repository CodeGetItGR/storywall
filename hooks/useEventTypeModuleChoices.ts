'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminKeys } from '@/hooks/useAdmin';
import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventTypeModuleChoicesDto, EventTypeModuleChoicesRequestDto } from '@/lib/api/types';

export function useEventTypeModuleChoices(eventTypeKey: string) {
    return useQuery({
        queryKey: adminKeys.eventTypeModuleChoices(eventTypeKey),
        queryFn: () => api.get<EventTypeModuleChoicesDto>(endpoints.admin.eventTypes.moduleChoices(eventTypeKey)),
    });
}

// The type's plans follow its lists, so they are read again with the public settings.
export function useSaveEventTypeModuleChoices(eventTypeKey: string) {
    const queryClient = useQueryClient();
    const refreshPlans = useRefreshPlans();
    return useMutation({
        mutationFn: (request: EventTypeModuleChoicesRequestDto) =>
            api.put<EventTypeModuleChoicesDto>(endpoints.admin.eventTypes.moduleChoices(eventTypeKey), request),
        onSuccess: (saved) => {
            queryClient.setQueryData(adminKeys.eventTypeModuleChoices(eventTypeKey), saved);
            void queryClient.invalidateQueries({ queryKey: adminKeys.eventTypeModules(eventTypeKey) });
            refreshPlans();
        },
    });
}
