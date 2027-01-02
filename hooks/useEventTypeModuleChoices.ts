'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminKeys } from '@/hooks/useAdmin';
import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventTypeModuleChoicesDto } from '@/lib/api/types';
import { choicesRequest, type ModuleFlip, withFlips } from '@/lib/eventTypeModules';

const readChoices = (eventTypeKey: string) => api.get<EventTypeModuleChoicesDto>(endpoints.admin.eventTypes.moduleChoices(eventTypeKey));

export function useEventTypeModuleChoices(eventTypeKey: string) {
    return useQuery({
        queryKey: adminKeys.eventTypeModuleChoices(eventTypeKey),
        queryFn: () => readChoices(eventTypeKey),
    });
}

// The server takes whole lists, so they are read again first: what another admin saved meanwhile stays. The type's
// plans follow its lists, so they are read again after it with the public settings.
export function useSaveEventTypeModuleChoices(eventTypeKey: string) {
    const queryClient = useQueryClient();
    const refreshPlans = useRefreshPlans();
    return useMutation({
        mutationFn: async (flips: readonly ModuleFlip[]) => {
            const saved = await readChoices(eventTypeKey);
            return api.put<EventTypeModuleChoicesDto>(
                endpoints.admin.eventTypes.moduleChoices(eventTypeKey),
                choicesRequest(withFlips(saved, flips)),
            );
        },
        onSuccess: (saved) => {
            queryClient.setQueryData(adminKeys.eventTypeModuleChoices(eventTypeKey), saved);
            void queryClient.invalidateQueries({ queryKey: adminKeys.eventTypeModules(eventTypeKey) });
            refreshPlans();
        },
    });
}
