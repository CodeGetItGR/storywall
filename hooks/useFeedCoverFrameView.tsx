'use client';

import { useMemo } from 'react';

import { FeedCoverFrameCamera } from '@/components/feed/edit/FeedCoverFrameCamera';
import { FramePhotoTools } from '@/components/saveMyDate/editor/photos/FramePhotoTools';
import { PhotoCameraButton } from '@/components/saveMyDate/editor/photos/PhotoCameraButton';
import type { FeedCoverFrame } from '@/hooks/useFeedCoverFrameContext';
import type { FramePhotoWrites } from '@/hooks/useFramePhotoTools';
import { usePhotoSize } from '@/hooks/usePhotoSize';
import { type CoverFrameMedia, coverFrameView, setCoverFramePosition, setCoverFrameZoom } from '@/lib/feedThemeFrame';
import type { RenderContext } from '@/lib/invitation/render';

// What the cover's frame draws: the event's cover photo where the host left it, and in edit mode the camera (which
// opens the event's cover photo) and, with a photo, the move and zoom tools, which write the cover's framePhoto.
// addPhotoHref: outside edit mode, the host's camera in the empty frame, a link to the cover photo's setting.
export function useFeedCoverFrameView(frame: FeedCoverFrame, eventCover: CoverFrameMedia | null, addPhotoHref?: string) {
    const { element, cover, ctx, tools } = frame;
    const coverId = cover.id;
    // A visitor's photo comes without its size, and without one it has nowhere to move in the frame.
    const isSizeMissing = eventCover !== null && !(eventCover.width && eventCover.height);
    const measured = usePhotoSize(tools && isSizeMissing ? eventCover.mediaUrl : null);

    return useMemo(() => {
        const coverMedia = eventCover && measured ? { ...eventCover, width: measured.width, height: measured.height } : eventCover;
        const view = coverFrameView(element, cover, ctx, coverMedia);
        if (!tools) {
            const photo = addPhotoHref && !coverMedia ? () => <PhotoCameraButton hasPhoto={false} href={addPhotoHref} /> : undefined;
            return { ...view, ctx: { ...view.ctx, canvasTools: photo ? { photo } : undefined } as RenderContext };
        }
        const writes: FramePhotoWrites | null = coverMedia
            ? {
                  position: (draft, _id, position) => setCoverFramePosition(draft, coverId, coverMedia, position),
                  zoom: (draft, _id, zoom) => setCoverFrameZoom(draft, coverId, coverMedia, zoom),
              }
            : null;
        const { onAddPhoto, fingerMoves } = tools;
        const canvasTools = {
            photo: onAddPhoto
                ? (_slot: unknown, hasPhoto: boolean) => <FeedCoverFrameCamera hasPhoto={hasPhoto} onAddPhoto={onAddPhoto} />
                : undefined,
            framePhoto: writes
                ? (drawn: typeof element) => (
                      <div data-feed-block-tools className="contents">
                          <FramePhotoTools
                              element={drawn}
                              edit={tools.edit}
                              writes={writes}
                              fingerMoves={fingerMoves}
                              hasCamera={Boolean(onAddPhoto)}
                          />
                      </div>
                  )
                : undefined,
        };
        return { ...view, ctx: { ...view.ctx, canvasTools } as RenderContext };
    }, [element, cover, ctx, eventCover, measured, tools, coverId, addPhotoHref]);
}
