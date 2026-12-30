'use client';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { InvitationVisitsDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { invitationVisitKeys } from '@/lib/invitationVisits';
import { LIVE_CONTENT_STALE_TIME } from '@/lib/queryClient';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { useActiveEvent, useIsHost } from '@/providers/EventProvider';

// How many times guests opened the event's invitation, for its hosts. null: no invitation, or no number to show.
export function useInvitationVisits(eventId: string): number | null {
    const event = useActiveEvent();
    const isHost = useIsHost();
    const hasInvitation = event?.id === eventId && event.status !== 'DRAFT' && isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY);
    const { data } = useQuery({
        queryKey: invitationVisitKeys.total(eventId),
        queryFn: () => api.get<InvitationVisitsDto>(endpoints.events.invitationVisits(eventId)),
        enabled: isHost && hasInvitation,
        staleTime: LIVE_CONTENT_STALE_TIME,
    });
    return data?.visits ?? null;
}
