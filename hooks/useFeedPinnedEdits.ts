'use client';

import { useCallback, useState } from 'react';

import { addPinnedPhoto, movePinnedPhoto, removePinnedPhoto } from '@/lib/feedPinned';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ImageUploader } from '@/lib/invitation/editorUploads';
import { newElementId } from '@/lib/invitation/listIds';
import { type PhotoProblem, uploadCheckedPhoto } from '@/lib/invitation/photoUpload';

// What the settings sheet does to the open Pinned photos section. Held in the store until Save. A photo that didn't
// go in says why until the next pick; the Add photo tile stays.
export function useFeedPinnedEdits(store: InvitationEditorStore, sectionId: string | null, upload: ImageUploader) {
    const [uploading, setUploading] = useState(false);
    const [failed, setFailed] = useState<{ sectionId: string; problem: PhotoProblem } | null>(null);

    const add = useCallback(
        async (file: File) => {
            if (!sectionId) return;
            setUploading(true);
            setFailed(null);
            const { image, problem } = await uploadCheckedPhoto(file, upload);
            setUploading(false);
            if (problem) setFailed({ sectionId, problem });
            else store.getState().edit(addPinnedPhoto(sectionId, newElementId(), image.mediaId));
        },
        [sectionId, store, upload],
    );
    const remove = useCallback(
        (photoId: string) => {
            if (sectionId) store.getState().edit(removePinnedPhoto(sectionId, photoId));
        },
        [sectionId, store],
    );
    const move = useCallback(
        (activeId: string, overId: string) => {
            if (sectionId) store.getState().edit(movePinnedPhoto(sectionId, activeId, overId));
        },
        [sectionId, store],
    );

    const problem = failed && failed.sectionId === sectionId ? failed.problem : null;

    return { uploading, problem, add, remove, move };
}
