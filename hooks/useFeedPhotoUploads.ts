'use client';

import { useCallback, useMemo } from 'react';

import { type StoredPhoto, usePhotoSlotUploads } from '@/hooks/usePhotoSlotUploads';
import type { PhotoUploadSlots } from '@/hooks/usePhotoUploads';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { FeedLayoutImageDto } from '@/lib/api/types';
import type { FeedEditSource } from '@/lib/feedEditSource';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { UploadedImage } from '@/lib/invitation/editorUploads';
import type { PhotoSlot } from '@/lib/invitation/photoSlots';

type FeedPhotoUploadsInput = {
    eventId: string;
    store: InvitationEditorStore;
    // Edit mode's media learns the new photo at once (useFeedUploadedMedia).
    remember: (image: Pick<UploadedImage, 'mediaId' | 'url'>) => void;
    // Where the photos go instead of the event's feed (KAN-280: a theme's own images).
    sendPhoto?: (body: FormData) => Promise<StoredPhoto>;
    // An unpaid event's photo limit (useDraftPhotoRoom); absent: none.
    hasRoomIn?: (slot: PhotoSlot) => Promise<boolean>;
    // FeedEditSource.track.
    track?: FeedEditSource['track'];
};

// Edit mode always has a signed-in host.
const canPick = () => true;

// The photo slots of the feed's Save my date sections: the people's photos and the galleries' photos, uploaded to the
// feed and held in the store until Save. A photo that didn't upload says why at its own place.
export function useFeedPhotoUploads({ eventId, store, remember, sendPhoto, hasRoomIn, track }: FeedPhotoUploadsInput): PhotoUploadSlots {
    const send = useCallback(
        (body: FormData) => (sendPhoto ? sendPhoto(body) : api.postForm<FeedLayoutImageDto>(endpoints.events.feedLayoutImages(eventId), body)),
        [eventId, sendPhoto],
    );
    const addUploaded = useCallback((mediaId: string, url: string) => remember({ mediaId, url }), [remember]);
    const { uploads, upload: uploadPhoto, report, issue } = usePhotoSlotUploads({ store, send, addUploaded, hasRoomIn });
    const upload = useCallback<PhotoUploadSlots['upload']>(
        (...photo) => (track ? track(uploadPhoto(...photo)) : uploadPhoto(...photo)),
        [track, uploadPhoto],
    );
    return useMemo(() => ({ uploads, upload, canPick, report, issue }), [issue, report, upload, uploads]);
}
