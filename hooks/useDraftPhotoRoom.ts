'use client';

import { useQueryClient } from '@tanstack/react-query';
import { produce } from 'immer';
import { useCallback, useMemo } from 'react';

import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { DraftPhotoLimitError, fitsUnpaidEvent, uploadedPhotoIds } from '@/lib/invitation/draftPhotos';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ImageUploader } from '@/lib/invitation/editorUploads';
import { type PhotoSlot, setSlotPhoto } from '@/lib/invitation/photoSlots';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { themeImageIds } from '@/lib/invitation/themeSwitch';

// Stands for the photo about to be sent.
const NEXT_PHOTO = 'next-photo';

export type DraftPhotoRoom = {
    // Whether a new photo may go in the slot: in the place of another always, as one more up to the limit.
    hasRoomIn: (slot: PhotoSlot) => Promise<boolean>;
    // The same uploader, refusing a photo that would be one too many.
    limited: (upload: ImageUploader) => ImageUploader;
};

// The photos an unpaid event's invitation has room for (lib/invitation/draftPhotos). null once the event is paid.
export function useDraftPhotoRoom(event: Pick<EventDetailResponseDto, 'status'>, store: InvitationEditorStore): DraftPhotoRoom | null {
    const queryClient = useQueryClient();
    const isDraft = event.status === 'DRAFT';

    // The photos used now. null when the theme didn't load, so its images can't be told from the host's: the server decides.
    const countNow = useCallback(async () => {
        const slug = store.getState().themeSlug;
        try {
            const theme = slug
                ? await queryClient.fetchQuery({
                      queryKey: invitationThemeKeys.publicTheme(slug),
                      queryFn: () => fetchInvitationTheme(slug),
                      staleTime: Infinity,
                  })
                : null;
            const themeIds = themeImageIds(theme?.assetUrls);
            const { document } = store.getState();
            return { document, themeIds, used: uploadedPhotoIds(document, themeIds) };
        } catch {
            return null;
        }
    }, [queryClient, store]);

    return useMemo(() => {
        if (!isDraft) return null;
        return {
            hasRoomIn: async (slot) => {
                const now = await countNow();
                if (!now) return true;
                const next = produce(now.document, setSlotPhoto(slot, { source: 'media', mediaId: NEXT_PHOTO }, { width: 1, height: 1 }));
                return fitsUnpaidEvent(now.used, uploadedPhotoIds(next, now.themeIds));
            },
            limited: (upload) => async (file) => {
                const now = await countNow();
                if (now && !fitsUnpaidEvent(now.used, new Set([...now.used, NEXT_PHOTO]))) throw new DraftPhotoLimitError();
                return upload(file);
            },
        };
    }, [countNow, isDraft]);
}
