'use client';

import { Minus, Move, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PhotoToolButton } from '@/components/saveMyDate/editor/photos/PhotoToolButton';
import { type FramePhotoWrites, type MovablePhoto, useFramePhotoTools } from '@/hooks/useFramePhotoTools';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import { cn } from '@/lib/utils';

type FramePhotoToolsProps = {
    element: MovablePhoto;
    edit: InvitationEditorState['edit'];
    // Where moves and zooms are written; the frame element itself by default.
    writes?: FramePhotoWrites;
    // One finger on the photo moves it, instead of scrolling the page.
    fingerMoves?: boolean;
    // The camera is at the bottom of the photo: the buttons go above it.
    hasCamera?: boolean;
    // In the setup guide a photo may be taller than the picture: the buttons stay in view while it scrolls, clear of the
    // sheet over the picture's bottom edge.
    staysInView?: boolean;
};

// Over any single photo, framed or not: a mouse drags it and the wheel zooms it; on a phone the
// move button drags it and two fingers zoom. The buttons are in the middle, away from
// the screen's edges, where a phone's back gesture starts.
export function FramePhotoTools({ element, edit, writes, fingerMoves = false, hasCamera = true, staysInView = false }: FramePhotoToolsProps) {
    const t = useTranslations('InvitationEditor.photos');
    const { surfaceRef, move, zoomIn, zoomOut, canZoomIn, canZoomOut } = useFramePhotoTools(element, edit, writes, fingerMoves);

    return (
        <>
            {/* Photo */}
            <div
                ref={surfaceRef}
                data-testid="frame-photo-surface"
                data-photo-move=""
                data-panning={move.isDragging}
                className={cn('absolute inset-0 z-[5] cursor-move select-none', fingerMoves ? 'touch-none' : 'touch-pan-x touch-pan-y')}
            />

            {/* Move and zoom: at their real size where the setup guide draws the frame smaller. On a photo too narrow for
                the row (a graduate's, three to a row) they stand at its right. */}
            <div
                data-photo-move=""
                className={cn('@container pointer-events-none absolute inset-0 z-10', staysInView && 'flex flex-col justify-end pb-6')}
            >
                <div
                    className={cn(
                        'pointer-events-auto inset-x-0 mx-auto flex w-max origin-bottom scale-[calc(1/var(--setup-scale,1))] gap-2',
                        '@max-[140px]:top-1.5 @max-[140px]:right-1.5 @max-[140px]:bottom-auto @max-[140px]:left-auto @max-[140px]:flex-col @max-[140px]:gap-1',
                        staysInView ? 'sticky bottom-17' : ['absolute', hasCamera ? 'bottom-16' : 'bottom-6'],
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
            </div>
        </>
    );
}
