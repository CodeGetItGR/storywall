'use client';

import { useMemo } from 'react';

import { useUpdateEvent } from '@/hooks/useEvent';
import { useCreateEventSession, useDeleteEventSession, useUpdateEventSession } from '@/hooks/useEventSessions';
import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useSaveGiftAccount } from '@/hooks/useGiftAccount';
import type { EventDetailResponseDto, EventPatchDto, EventResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';

export type InvitationSetupTarget = Pick<
    EventWriter,
    'createSession' | 'updateSession' | 'deleteSession' | 'saveGiftAccount' | 'saveLayout' | 'latestLayout'
> & { saveEvent: (patch: EventPatchDto) => Promise<EventDetailResponseDto | EventResponseDto> };

// Where the setup guide saves: the writer when there is no event yet, else the event. receptionId: the saved reception,
// the only session it updates.
export function useInvitationSetupTarget(eventId: string, receptionId: string, writer?: EventWriter): InvitationSetupTarget {
    const { mutateAsync: saveEvent } = useUpdateEvent(eventId);
    const { mutateAsync: createSession } = useCreateEventSession();
    const { mutateAsync: updateReception } = useUpdateEventSession(receptionId, eventId);
    const { mutateAsync: deleteSession } = useDeleteEventSession(eventId);
    const { mutateAsync: saveLayout } = useFeedLayoutSave(eventId);
    const { mutateAsync: saveGiftAccount } = useSaveGiftAccount(eventId);

    return useMemo(
        () =>
            writer ?? {
                saveEvent,
                createSession,
                updateSession: (_id, patch) => updateReception(patch),
                deleteSession,
                saveLayout,
                saveGiftAccount,
                latestLayout: () => fetchFeedLayout(eventId),
            },
        [createSession, deleteSession, eventId, saveEvent, saveGiftAccount, saveLayout, updateReception, writer],
    );
}
