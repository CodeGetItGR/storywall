'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useEvent } from '@/hooks/useEvent';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventTypeConvention, EventTypeModuleResponseDto, ModuleKey } from '@/lib/api/types';

export const eventTypeModuleKeys = {
    list: (eventType: string) => ['event-types', eventType, 'modules'] as const,
};

// GET /api/event-types/{eventType}/modules — the modules an event of this type can have. The server
// leaves out UNSUPPORTED ones; they are filtered here too, in case. The same matrix the server checks
// before selling a feature add-on (MODULE_NOT_AVAILABLE, KAN-247).
export async function fetchEventTypeModuleKeys(eventType: string): Promise<ModuleKey[]> {
    const rows = await api.get<EventTypeModuleResponseDto[]>(endpoints.eventTypes.modules(eventType));
    return rows.filter((row) => row.applicability !== 'UNSUPPORTED').map((row) => row.moduleKey);
}

export function useEventTypeModuleKeys(eventType: EventTypeConvention | null | undefined, enabled = true) {
    const { isAuthenticated } = useAuth();

    return useQuery({
        queryKey: eventTypeModuleKeys.list(eventType ?? ''),
        queryFn: () => fetchEventTypeModuleKeys(eventType!),
        enabled: Boolean(eventType) && enabled && isAuthenticated,
        staleTime: 60 * 1000,
    });
}

/** The modules the event's type supports, as a set, once both the event and its type's modules are read. */
export function useEventSupportedModules(eventId: string | null) {
    const event = useEvent(eventId);
    const modules = useEventTypeModuleKeys(event.data?.eventType);
    const data = useMemo(() => (modules.data ? new Set<string>(modules.data) : undefined), [modules.data]);

    return {
        data,
        isLoading: event.isLoading || modules.isLoading,
        isError: event.isError || modules.isError,
    };
}
