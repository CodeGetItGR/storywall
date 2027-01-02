'use client';

import { FramePhotoTools } from '@/components/saveMyDate/editor/photos/FramePhotoTools';
import { useFieldPhotoTools } from '@/hooks/useFieldPhotoTools';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { FieldPhoto } from '@/lib/invitation/fieldPhotoPlace';

type FieldPhotoToolsProps = {
    photo: FieldPhoto;
    edit: InvitationEditorState['edit'];
    // Other photo buttons are at the bottom: these go above them.
    hasCamera?: boolean;
    staysInView?: boolean;
};

// Moves and zooms any single photo a section holds: a person's, a graduate's or the photo band's, framed or not.
export function FieldPhotoTools({ photo, edit, hasCamera, staysInView }: FieldPhotoToolsProps) {
    const { element, writes } = useFieldPhotoTools(photo);
    return <FramePhotoTools element={element} edit={edit} writes={writes} hasCamera={hasCamera} staysInView={staysInView} />;
}
