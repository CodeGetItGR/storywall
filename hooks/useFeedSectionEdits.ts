'use client';

import { useCallback, useState } from 'react';

import { addFeedBlockPhoto, colorFeedBlockText } from '@/lib/feedBlockEdits';
import { setSectionColor } from '@/lib/feedSectionBackground';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ImageUploader, UploadedImage } from '@/lib/invitation/editorUploads';
import { newElementId } from '@/lib/invitation/listIds';
import { settingMergeKey } from '@/lib/invitation/sectionSettings';

type FeedSectionEditsInput = {
    store: InvitationEditorStore;
    upload: ImageUploader;
    // Edit mode's media learns the new photo at once (useFeedUploadedMedia).
    remember: (image: Pick<UploadedImage, 'mediaId' | 'url'>) => void;
    // The text fields each section shows, for the colour of fields with no style of their own.
    fieldPaths: (sectionId: string) => string[];
};

// What the host does to a Save my date section as a whole: a photo in it, one colour for its text, and its own
// background colour. One upload at a time; a failed one leaves the section as it was. Changing colours is one undo step.
export function useFeedSectionEdits({ store, upload, remember, fieldPaths }: FeedSectionEditsInput) {
    const [uploadingId, setUploadingId] = useState<string | null>(null);
    // The section whose photo didn't upload.
    const [failedId, setFailedId] = useState<string | null>(null);

    const addPhoto = useCallback(
        async (sectionId: string, file: File) => {
            setUploadingId(sectionId);
            setFailedId(null);
            try {
                const image = await upload(file);
                remember(image);
                store.getState().edit(addFeedBlockPhoto(sectionId, newElementId(), image.mediaId));
                return true;
            } catch {
                setFailedId(sectionId);
                return false;
            } finally {
                setUploadingId((current) => (current === sectionId ? null : current));
            }
        },
        [remember, store, upload],
    );
    const setBackgroundColor = useCallback(
        (sectionId: string, color: string | undefined) =>
            store.getState().edit(setSectionColor(sectionId, color), color === undefined ? undefined : settingMergeKey(sectionId, 'background')),
        [store],
    );
    const setTextColor = useCallback(
        (sectionId: string, color: string) => store.getState().edit(colorFeedBlockText(sectionId, color, fieldPaths(sectionId)), `block-color-${sectionId}`),
        [fieldPaths, store],
    );

    return { uploadingId, failedId, addPhoto, setTextColor, setBackgroundColor };
}
