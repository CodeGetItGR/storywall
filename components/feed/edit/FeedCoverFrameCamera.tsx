'use client';

import { type MouseEvent, useCallback } from 'react';

import { PhotoCameraButton } from '@/components/saveMyDate/editor/photos/PhotoCameraButton';

type FeedCoverFrameCameraProps = { hasPhoto: boolean; onAddPhoto: () => void };

// The camera in the cover's frame (KAN-329): opens the event's cover photo, the same as in the event's settings.
export function FeedCoverFrameCamera({ hasPhoto, onAddPhoto }: FeedCoverFrameCameraProps) {
    const onClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation();
            onAddPhoto();
        },
        [onAddPhoto],
    );
    return <PhotoCameraButton hasPhoto={hasPhoto} onClick={onClick} />;
}
