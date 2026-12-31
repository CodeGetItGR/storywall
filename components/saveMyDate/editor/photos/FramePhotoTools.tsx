'use client';

import { Minus, Move, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PhotoToolButton } from '@/components/saveMyDate/editor/photos/PhotoToolButton';
import { type FramePhotoWrites, useFramePhotoTools } from '@/hooks/useFramePhotoTools';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import { cn } from '@/lib/utils';

type FramePhotoToolsProps = {
    element: PhotoFrameElement;
    edit: InvitationEditorState['edit'];
    // Where moves and zooms are written; the frame element itself by default.
    writes?: FramePhotoWrites;
    // One finger on the photo moves it, instead of scrolling the page.
    fingerMoves?: boolean;
    // The camera is at the bottom of the frame: the buttons go above it.
    hasCamera?: boolean;
};

// Over a framed photo: a mouse drags it and the wheel zooms it; on a phone the
// move button drags it and two fingers zoom. The buttons are in the middle, away from
// the screen's edges, where a phone's back gesture starts.
export function FramePhotoTools({ element, edit, writes, fingerMoves = false, hasCamera = true }: FramePhotoToolsProps) {
    const t = useTranslations('InvitationEditor.photos');
    const { surfaceRef, move, zoomIn, zoomOut, canZoomIn, canZoomOut } = useFramePhotoTools(element, edit, writes, fingerMoves);

    return (
        <>
            {/* Photo */}
            <div
                ref={surfaceRef}
                data-testid="frame-photo-surface"
                data-panning={move.isDragging}
                className={cn('absolute inset-0 z-[5] cursor-move select-none', fingerMoves ? 'touch-none' : 'touch-pan-x touch-pan-y')}
            />

            {/* Move and zoom: at their real size where the setup guide draws the frame smaller */}
            <div
                className={cn(
                    'absolute inset-x-0 z-10 mx-auto flex w-max origin-bottom scale-[calc(1/var(--setup-scale,1))] gap-2',
                    hasCamera ? 'bottom-16' : 'bottom-6',
                )}
            >
                <PhotoToolButton label={t('zoomOut')} onClick={zoomOut} disabled={!canZoomOut}>
                    <Minus className="h-5 w-5" aria-hidden="true" />
                </PhotoToolButton>
                <PhotoToolButton label={t('move')} data-dragging={move.isDragging} className="cursor-move touch-none" {...move.handlers}>
                    <Move className="h-[18px] w-[18px]" aria-hidden="true" />
                </PhotoToolButton>
                <PhotoToolButton label={t('zoomIn')} onClick={zoomIn} disabled={!canZoomIn}>
                    <Plus className="h-5 w-5" aria-hidden="true" />
                </PhotoToolButton>
            </div>
        </>
    );
}
