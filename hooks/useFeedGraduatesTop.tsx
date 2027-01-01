'use client';

import { useCallback, useMemo } from 'react';

import type { FeedCoverTools } from '@/components/feed/layout/FeedTopFrame';
import { graduateMoveTool, graduatePhotoSlot, type GraduatePhotoTool } from '@/lib/feedGraduates';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { addListItem } from '@/lib/invitation/listEdits';
import { newSectionId } from '@/lib/invitation/newSection';

type FeedGraduatesTopInput = {
    store: InvitationEditorStore;
    // The layout's cover block, which holds the graduates.
    coverId: string;
    // Opens one block's settings (useFeedEditPanels), with one item of its list open.
    openSettings: (sectionId: string, itemId?: string | null) => void;
    // Edit mode's photo tools in the Save my date sections (useFeedEditBlockTools).
    canvasTools: CanvasTools | undefined;
};

// Edit mode on a Graduation event's top (KAN-306): the empty top adds a graduate to the cover and opens the cover's
// settings on it, and each graduate's photo gets the person photo tools the Graduates section uses, its camera in the
// middle of a tile without a photo.
export function useFeedGraduatesTop({
    store,
    coverId,
    openSettings,
    canvasTools,
}: FeedGraduatesTopInput): Required<Pick<FeedCoverTools, 'onAddGraduate' | 'graduatePhotoTool'>> {
    const onAddGraduate = useCallback(() => {
        const graduateId = newSectionId();
        store.getState().edit(addListItem(coverId, 'coverGraduates', graduateId));
        openSettings(coverId, graduateId);
    }, [coverId, openSettings, store]);

    const graduatePhotoTool = useCallback<GraduatePhotoTool>(
        (graduate, photo, src) => {
            const slot = graduatePhotoSlot(coverId, graduate.id);
            const hasPhoto = Boolean(graduate.photo);
            const place = (
                // Pinned to the tile: a tall photo would stretch it, and show another part than guests see.
                <div className="absolute inset-0">
                    {photo}
                    {/* Move and zoom */}
                    {graduateMoveTool(canvasTools, slot, graduate, src)}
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
