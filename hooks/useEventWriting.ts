'use client';

import { useMutation } from '@tanstack/react-query';

import { useUpdateEvent } from '@/hooks/useEvent';
import { useUploadMedia } from '@/hooks/useMedia';
import type { EventDetailResponseDto, EventPatchDto, EventResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';

type SavedEvent = EventDetailResponseDto | EventResponseDto;

// Saves an event's own fields: through the writer when there is no event yet, else on the event.
export function useEventPatch(eventId: string, writer?: Pick<EventWriter, 'saveEvent'>) {
    const onEvent = useUpdateEvent(eventId);
    const written = useMutation<SavedEvent, Error, EventPatchDto>({
        mutationFn: (patch) => (writer ? writer.saveEvent(patch) : onEvent.mutateAsync(patch)),
    });
    return writer ? written : onEvent;
}

type CoverUpload = Parameters<ReturnType<typeof useUploadMedia>['mutate']>[0];

// Uploads a cover photo, to the writer when there is no event yet.
export function useCoverUpload(writer?: Pick<EventWriter, 'uploadCover'>) {
    const toEvent = useUploadMedia();
    const written = useMutation({
        mutationFn: (input: CoverUpload) => (writer ? writer.uploadCover(input.file) : toEvent.mutateAsync(input)),
    });
    return writer ? written : toEvent;
}
