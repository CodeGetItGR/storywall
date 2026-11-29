'use client';

import { useCallback, useMemo } from 'react';

import type { FeedCoverTools } from '@/components/feed/layout/FeedTopFrame';
import { graduatePhotoSlot, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { addListItem } from '@/lib/invitation/listEdits';
import { newSectionId } from '@/lib/invitation/newSection';

type FeedGraduatesTopInput = {
    store: InvitationEditorStore;
    // The layout's cover block, which holds the graduates.
    coverId: string;
    // Opens one block's settings (useFeedEditPanels).
    openSettings: (sectionId: string) => void;
    // Edit mode's photo tools in the Save my date sections (useFeedEditBlockTools).
    canvasTools: CanvasTools | undefined;
};

// Edit mode on a Graduation event's top (KAN-306): the empty top adds a graduate to the cover and opens the cover's
// settings, and each graduate's photo gets the person photo tools the Graduates section uses, its camera in the
// middle of a tile without a photo.
export function useFeedGraduatesTop({ store, coverId, openSettings, canvasTools }: FeedGraduatesTopInput): Required<FeedCoverTools> {
    const onAddGraduate = useCallback(() => {
        store.getState().edit(addListItem(coverId, 'coverGraduates', newSectionId()));
        openSettings(coverId);
    }, [coverId, openSettings, store]);

    const graduatePhotoTool = useCallback<GraduatePhotoTool>(
        (graduate, photo) => {
            const slot = graduatePhotoSlot(coverId, graduate.id);
            const hasPhoto = Boolean(graduate.photo);
            const place = (
                <div className="relative h-full w-full">
                    {photo}
                    {/* Camera, or the upload of a new photo */}
                    {canvasTools?.photo?.(slot, hasPhoto)}
                </div>
            );
            return canvasTools?.personPhoto ? canvasTools.personPhoto(slot, hasPhoto, place) : place;
        },
        [canvasTools, coverId],
    );

    return useMemo(() => ({ onAddGraduate, graduatePhotoTool }), [graduatePhotoTool, onAddGraduate]);
}
