'use client';

import { useTranslations } from 'next-intl';

import { PhotoCameraButton } from '@/components/saveMyDate/editor/photos/PhotoCameraButton';
import { PhotoUploadProgress } from '@/components/saveMyDate/editor/photos/PhotoUploadProgress';
import { MediaFileInput } from '@/components/ui/MediaFileInput';
import { usePhotoSlot } from '@/hooks/usePhotoSlot';
import type { PhotoSlot } from '@/lib/invitation/photoSlots';
import { PHOTO_ACCEPT } from '@/lib/invitation/photoUpload';

type PhotoSlotToolProps = {
    slot: PhotoSlot;
    // With a photo the camera is a small button at the bottom; without one it sits in the middle with a label.
    hasPhoto: boolean;
    // A small camera also without a photo, where a design draws something in its place.
    isSmall?: boolean;
};

// The camera on one photo slot of the canvas (old wedartCameraIcon): adds or
// replaces the photo, and shows the upload while it runs.
export function PhotoSlotTool({ slot, hasPhoto, isSmall }: PhotoSlotToolProps) {
    const t = useTranslations('InvitationEditor.photos');
    const { isAvailable, inputRef, pick, onFile, percent } = usePhotoSlot(slot);
    if (!isAvailable) return null;

    return (
        <>
            {/* Camera */}
            {percent === null && <PhotoCameraButton hasPhoto={hasPhoto} isSmall={isSmall} onClick={pick} />}
            <MediaFileInput ref={inputRef} accept={PHOTO_ACCEPT} hidden onChange={onFile} data-testid="photo-slot-input" />

            {/* Upload */}
            {percent !== null && <PhotoUploadProgress percent={percent} label={t('uploading')} />}
        </>
    );
}
