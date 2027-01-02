'use client';

import { useMemo } from 'react';

import type { FramePhotoWrites, MovablePhoto } from '@/hooks/useFramePhotoTools';
import { usePhotoSize } from '@/hooks/usePhotoSize';
import { type FieldPhoto, setFieldPhotoPosition, setFieldPhotoZoom } from '@/lib/invitation/fieldPhotoPlace';
import { photoFieldSlot, photoSlotKey } from '@/lib/invitation/photoSlots';

// A section's own photo as the move and zoom tools take it, written beside the photo. A theme's frame needs the photo's
// own size to move it, so it is measured here and saved with the first move; a guest's page measures nothing.
export function useFieldPhotoTools({ slot, src, place }: FieldPhoto): { element: MovablePhoto; writes: FramePhotoWrites } {
    const { sectionId, path } = slot;
    const size = usePhotoSize(place.imageWidth && place.imageHeight ? null : src);

    const writes = useMemo<FramePhotoWrites>(() => {
        const field = photoFieldSlot(sectionId, path);
        return {
            position: (draft, _id, position) => setFieldPhotoPosition(draft, field, position, size),
            zoom: (draft, _id, zoom) => setFieldPhotoZoom(draft, field, zoom, size),
        };
    }, [path, sectionId, size]);

    return { element: { id: photoSlotKey(slot), imageX: place.imageX, imageY: place.imageY, zoom: place.zoom }, writes };
}
