'use client';

import { Dialog } from '@base-ui/react/dialog';
import { ChevronLeft, ChevronRight, Download, Flag, Loader2, Trash2, VideoOff, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode, TouchEvent as ReactTouchEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { PresignedVideo } from '@/components/common/PresignedVideo';
import { ProtectedImage } from '@/components/common/ProtectedImage';
import { VideoFailureDetail } from '@/components/common/VideoFailureDetail';
import type { PrintToggle } from '@/components/gallery/print/PrintToggleButton';
import { PrintToggleButton } from '@/components/gallery/print/PrintToggleButton';
import { ProCreditLine } from '@/components/vendors/ProCreditLine';
import { useRecordProMediaView } from '@/hooks/useContentViews';
import { useImageZoomPan } from '@/hooks/useImageZoomPan';
import { useMediaAlt } from '@/hooks/useMediaAlt';
import { useOverlayHistory } from '@/hooks/useOverlayHistory';
import type { MediaResponseDto } from '@/lib/api/types';

const SWIPE_THRESHOLD_PX = 50;
const SWIPE_TRANSITION_MS = 260;
const SWIPE_RESISTANCE = 0.35;

interface GalleryViewerProps {
    media: MediaResponseDto | null;
    canDownloadOriginal: boolean;
    canDelete: boolean;
    canReport: boolean;
    reportOpen: boolean;
    /** The delete question is on top. */
    deleteOpen: boolean;
    originalError: string | null;
    isDownloadingOriginal: boolean;
    /** The print pick button for the open photo; absent while print picks are unavailable. */
    printToggle?: PrintToggle | null;
    hasPrevious: boolean;
    hasNext: boolean;
    onClose: () => void;
    onDownloadOriginal: () => void;
    onDelete: () => void;
    onReport: () => void;
    onPrevious: () => void;
    onNext: () => void;
    /** Dialogs opened from the viewer (report, delete). Inside it, so Escape and focus belong to the one on top. */
    children?: ReactNode;
}

export function GalleryViewer({
    media,
    canDownloadOriginal,
    canDelete,
    canReport,
    reportOpen,
    deleteOpen,
    originalError,
    isDownloadingOriginal,
    printToggle,
    hasPrevious,
    hasNext,
    onClose,
    onDownloadOriginal,
    onDelete,
    onReport,
    onPrevious,
    onNext,
    children,
}: GalleryViewerProps) {
    const t = useTranslations('GalleryPage');
    const mediaAlt = useMediaAlt();
    // A Pro item on screen counts as one view for its vendor (2026-10-29).
    useRecordProMediaView(media);
    const { requestClose } = useOverlayHistory(media !== null, onClose);
    const handleOpenChange = useCallback(
        (open: boolean) => {
            if (!open) requestClose();
        },
        [requestClose],
    );

    // Closing gives focus to the photo last shown, not the one first opened.
    const lastMediaIdRef = useRef<string | null>(null);
    useEffect(() => {
        if (media) lastMediaIdRef.current = media.id;
    }, [media]);
    const photoButton = useCallback(() => document.querySelector<HTMLElement>(`[data-media-id="${lastMediaIdRef.current}"]`) ?? true, []);

    const [dragX, setDragX] = useState(0);
    const [dragTransitionEnabled, setDragTransitionEnabled] = useState(false);
    const [enterOffset, setEnterOffset] = useState<'0' | '100%' | '-100%'>('0');

    const popupRef = useRef<HTMLDivElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
    const isNavigatingRef = useRef(false);
    const navigationTimerRef = useRef<number | null>(null);

    const isImage = media?.mediaType !== 'VIDEO';
    const zoom = useImageZoomPan(containerRef);
    const { reset: resetZoom } = zoom;

    // Each photo opens unzoomed.
    useEffect(() => {
        resetZoom();
    }, [media?.id, resetZoom]);

    useEffect(
        () => () => {
            if (navigationTimerRef.current !== null) window.clearTimeout(navigationTimerRef.current);
        },
        [],
    );

    // The photo behind a dialog stays the one it is about.
    const dialogOpen = reportOpen || deleteOpen;

    const triggerPrevious = useCallback(() => {
        if (!hasPrevious || dialogOpen) return;
        setEnterOffset('-100%');
        onPrevious();
    }, [dialogOpen, hasPrevious, onPrevious]);

    const triggerNext = useCallback(() => {
        if (!hasNext || dialogOpen) return;
        setEnterOffset('100%');
        onNext();
    }, [dialogOpen, hasNext, onNext]);

    // A video must not keep playing behind the report dialog. Resume only what we paused.
    useEffect(() => {
        if (!reportOpen) return;
        const element = containerRef.current?.querySelector('video');
        if (!element || element.paused) return;
        element.pause();
        return () => {
            // On unmount the element is already detached; starting it would play audio off-page.
            if (element.isConnected) void element.play()?.catch(() => undefined);
        };
    }, [reportOpen]);

    useEffect(() => {
        if (!media) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            // Not from a dialog on top of the viewer.
            const dialog = event.target instanceof Element ? event.target.closest('[role="dialog"], [role="alertdialog"]') : null;
            if (dialog && dialog !== popupRef.current) return;
            if (event.key === 'ArrowLeft') triggerPrevious();
            if (event.key === 'ArrowRight') triggerNext();
        };

        // Capture: the dialog stops arrow keys from bubbling up to the window.
        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [media, triggerNext, triggerPrevious]);

    const handleSwipeStart = useCallback((event: ReactTouchEvent<HTMLDivElement>) => {
        if (isNavigatingRef.current) return;
        const touch = event.touches[0];
        swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
        setDragTransitionEnabled(false);
    }, []);

    const handleSwipeMove = useCallback(
        (event: ReactTouchEvent<HTMLDivElement>) => {
            const start = swipeStartRef.current;
            if (!start) return;

            const touch = event.touches[0];
            const deltaX = touch.clientX - start.x;
            const deltaY = touch.clientY - start.y;
            if (Math.abs(deltaY) > Math.abs(deltaX)) return;

            const goingPrevious = deltaX > 0;
            const resistance = (goingPrevious && !hasPrevious) || (!goingPrevious && !hasNext) ? SWIPE_RESISTANCE : 1;
            setDragX(deltaX * resistance);
        },
        [hasNext, hasPrevious],
    );

    const handleSwipeEnd = useCallback(() => {
        const start = swipeStartRef.current;
        swipeStartRef.current = null;
        if (!start) return;

        const goingPrevious = dragX > 0;
        const canNavigate = goingPrevious ? hasPrevious : hasNext;

        if (Math.abs(dragX) < SWIPE_THRESHOLD_PX || !canNavigate) {
            setDragTransitionEnabled(true);
            setDragX(0);
            return;
        }

        const containerWidth = containerRef.current?.offsetWidth ?? window.innerWidth;
        isNavigatingRef.current = true;
        setDragTransitionEnabled(true);
        setDragX(goingPrevious ? containerWidth + 40 : -(containerWidth + 40));

        navigationTimerRef.current = window.setTimeout(() => {
            setDragTransitionEnabled(false);
            setDragX(0);
            if (goingPrevious) triggerPrevious();
            else triggerNext();
            isNavigatingRef.current = false;
        }, SWIPE_TRANSITION_MS);
    }, [dragX, hasNext, hasPrevious, triggerNext, triggerPrevious]);

    const handleSwipeCancel = useCallback(() => {
        swipeStartRef.current = null;
        if (isNavigatingRef.current) return;
        setDragTransitionEnabled(true);
        setDragX(0);
    }, []);

    const handleTouchStart = useCallback(
        (event: ReactTouchEvent<HTMLDivElement>) => {
            if (!isImage) {
                handleSwipeStart(event);
                return;
            }

            zoom.handleTouchStart(event);
            if (event.touches.length === 1 && !zoom.isZoomed) handleSwipeStart(event);
        },
        [handleSwipeStart, isImage, zoom],
    );

    const handleTouchMove = useCallback(
        (event: ReactTouchEvent<HTMLDivElement>) => {
            if (!isImage) {
                handleSwipeMove(event);
                return;
            }

            if (event.touches.length >= 2 || zoom.isZoomed) {
                zoom.handleTouchMove(event);
                return;
            }
            handleSwipeMove(event);
        },
        [handleSwipeMove, isImage, zoom],
    );

    const handleTouchEnd = useCallback(
        (event: ReactTouchEvent<HTMLDivElement>) => {
            if (!isImage) {
                handleSwipeEnd();
                return;
            }

            const wasZoomed = zoom.isZoomed;
            zoom.handleTouchEnd(event);
            if (!wasZoomed) handleSwipeEnd();
        },
        [handleSwipeEnd, isImage, zoom],
    );

    const handleTouchCancel = useCallback(() => {
        zoom.reset();
        handleSwipeCancel();
    }, [handleSwipeCancel, zoom]);

    if (!media) return null;

    return (
        <Dialog.Root open onOpenChange={handleOpenChange}>
            <Dialog.Portal>
                <Dialog.Popup
                    ref={popupRef}
                    aria-label={t('viewerLabel')}
                    finalFocus={photoButton}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 outline-none"
                >
                    {/* Viewer close button */}
                    <Dialog.Close className="absolute top-4 right-4 z-10 rounded-full bg-black/50 p-2 text-white" aria-label={t('closeViewer')}>
                        <X className="h-5 w-5" />
                    </Dialog.Close>
                    {/* Previous/next navigation */}
                    {hasPrevious && (
                        <button
                            type="button"
                            onClick={triggerPrevious}
                            className="absolute top-1/2 left-2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white sm:left-4"
                            aria-label={t('previousMedia')}
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                    )}
                    {hasNext && (
                        <button
                            type="button"
                            onClick={triggerNext}
                            className="absolute top-1/2 right-2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white sm:right-4"
                            aria-label={t('nextMedia')}
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    )}
                    <div className="flex h-full w-full max-w-5xl flex-col items-center justify-center gap-3 py-4">
                        {/* Viewer image */}
                        <div
                            key={media.id}
                            ref={containerRef}
                            className="motion-gallery-media relative h-[70vh] w-full touch-none overflow-hidden"
                            style={
                                {
                                    transform: `translateX(${dragX}px)`,
                                    transition: dragTransitionEnabled ? `transform ${SWIPE_TRANSITION_MS}ms var(--motion-ease-standard)` : 'none',
                                    '--gallery-media-enter-offset': enterOffset,
                                } as CSSProperties
                            }
                            onTouchStart={handleTouchStart}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={handleTouchCancel}
                        >
                            {media.mediaType === 'VIDEO' && media.status === 'PROCESSING' ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm font-semibold text-white/75">
                                    <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                                    <p>{t('videoProcessing')}</p>
                                </div>
                            ) : media.mediaType === 'VIDEO' && media.status === 'FAILED' ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-8 text-center text-sm font-semibold text-white/75">
                                    <VideoOff className="h-7 w-7" aria-hidden="true" />
                                    <p>{t('videoFailed')}</p>
                                    <VideoFailureDetail metadata={media.metadata} />
                                </div>
                            ) : !media.mediaUrl ? null : media.mediaType === 'VIDEO' ? (
                                <PresignedVideo src={media.mediaUrl} controls playsInline className="h-full w-full object-contain" />
                            ) : (
                                <div
                                    className="h-full w-full"
                                    style={{
                                        transform: `translate(${zoom.translate.x}px, ${zoom.translate.y}px) scale(${zoom.scale})`,
                                        transition: zoom.isTransitionEnabled ? 'transform 200ms var(--motion-ease-standard)' : 'none',
                                    }}
                                >
                                    <ProtectedImage src={media.mediaUrl} alt={mediaAlt(media)} fill sizes="100vw" className="object-contain" />
                                </div>
                            )}
                        </div>
                        {/* Credit */}
                        <ProCreditLine credit={media.proCredit} mediaType={media.mediaType} className="text-white/85" />
                        {/* Viewer actions */}
                        {(printToggle || canDownloadOriginal || canDelete || canReport) && (
                            <div className="flex flex-wrap items-center justify-center gap-2 px-4">
                                {printToggle && <PrintToggleButton toggle={printToggle} />}
                                {canDownloadOriginal && (
                                    <button
                                        type="button"
                                        onClick={onDownloadOriginal}
                                        disabled={isDownloadingOriginal}
                                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
                                    >
                                        {isDownloadingOriginal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                                        {t('downloadOriginal')}
                                    </button>
                                )}
                                {canReport && (
                                    <button
                                        type="button"
                                        onClick={onReport}
                                        className="inline-flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-sm font-semibold text-white"
                                    >
                                        <Flag className="h-4 w-4" aria-hidden="true" />
                                        {t('reportMedia')}
                                    </button>
                                )}
                                {canDelete && (
                                    <button
                                        type="button"
                                        onClick={onDelete}
                                        className="inline-flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-sm font-semibold text-white"
                                    >
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                        {t('deleteMedia')}
                                    </button>
                                )}
                            </div>
                        )}
                        {originalError && <p className="text-xs text-rose-200">{originalError}</p>}
                        {printToggle?.error && (
                            <p role="alert" className="text-xs text-rose-200">
                                {printToggle.error}
                            </p>
                        )}
                    </div>

                    {/* Report and delete dialogs */}
                    {children}
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
