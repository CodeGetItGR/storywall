'use client';

import { FeedPhotoIssue } from '@/components/feed/edit/FeedPhotoIssue';
import { FieldPhotoTools } from '@/components/saveMyDate/editor/photos/FieldPhotoTools';
import { FramePhotoTools } from '@/components/saveMyDate/editor/photos/FramePhotoTools';
import { PhotoSlotTool } from '@/components/saveMyDate/editor/photos/PhotoSlotTool';
import { usePhotoSlot } from '@/hooks/usePhotoSlot';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { FieldPhoto } from '@/lib/invitation/fieldPhotoPlace';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import { type PhotoSlot, photoSlotKey } from '@/lib/invitation/photoSlots';

type FeedFramePhotoToolsProps = { element: PhotoFrameElement; edit: InvitationEditorState['edit'] };

// Moves and zooms the photo in the theme's frame. A drag on it never opens the block's settings.
export function FeedFramePhotoTools({ element, edit }: FeedFramePhotoToolsProps) {
    return (
        <div data-feed-block-tools className="contents">
            <FramePhotoTools element={element} edit={edit} />
        </div>
    );
}

// Moves and zooms a section's own photo, except while a new one uploads.
// hasCamera: its change and delete are at the bottom.
export function FeedFieldPhotoTools({ photo, edit, hasCamera }: { photo: FieldPhoto; edit: InvitationEditorState['edit']; hasCamera: boolean }) {
    const { percent } = usePhotoSlot(photo.slot);
    if (percent !== null) return null;
    return (
        <div data-feed-block-tools className="contents">
            <FieldPhotoTools photo={photo} edit={edit} hasCamera={hasCamera} />
        </div>
    );
}

// The frame's camera, and why a photo isn't in it.
export function FeedFrameCamera({ slot, hasPhoto }: { slot: PhotoSlot; hasPhoto: boolean }) {
    return (
        <>
            <PhotoSlotTool slot={slot} hasPhoto={hasPhoto} />
            <div className="absolute inset-x-3 top-3 z-20">
                <FeedPhotoIssue photoKey={photoSlotKey(slot)} />
            </div>
        </>
    );
}
