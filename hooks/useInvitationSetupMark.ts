'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { eventKeys, fetchEventDetail, useUpdateEvent } from '@/hooks/useEvent';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import { markedSettings, rememberSetupOnDevice, type SetupMarker, setupMarker } from '@/lib/invitationSetup/opening';

// Marks the event's setup wizard closed or finished, on this device at once and then on the event.
// askedMemberId: the host the wizard asked for their role; null when it didn't. writer: keeps the mark itself, with no event.
export function useInvitationSetupMark(event: EventDetailResponseDto, askedMemberId: string | null, writer?: EventWriter) {
    const queryClient = useQueryClient();
    const { mutateAsync: patchEvent } = useUpdateEvent(event.id);
    const { mutate: save } = useMutation({
        // One at a time: each starts from what the one before saved.
        scope: { id: `invitation-setup-mark-${event.id}` },
        mutationFn: async (marker: SetupMarker) => {
            // The save replaces all the event's settings, and another host may have changed them since this device read the event.
            const now = await fetchEventDetail(event.id);
            queryClient.setQueryData(eventKeys.detail(event.id), now);
            const brandingSettings = markedSettings(now, marker, askedMemberId);
            if (brandingSettings) await patchEvent({ brandingSettings });
        },
        // A failure isn't the host's concern: this device remembers.
    });

    return useCallback(
        (marker: SetupMarker) => {
            const next = setupMarker(event) === 'done' ? 'done' : marker;
            if (writer) {
                writer.mark(next);
                return;
            }
            rememberSetupOnDevice(event.id, next);
            save(next);
        },
        [event, save, writer],
    );
}
