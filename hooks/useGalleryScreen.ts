'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ChangeEvent, type MouseEvent, type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useEventRouteContext } from '@/components/routing/EventRouteGate';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useContentAccess } from '@/hooks/useContentAccess';
import { useGalleryAlbum } from '@/hooks/useGalleryAlbum';
import { useGallerySelection } from '@/hooks/useGallerySelection';
import { useGalleryUploadNotices } from '@/hooks/useGalleryUploadNotices';
import { useInfiniteScrollSentinel } from '@/hooks/useInfiniteScrollSentinel';
import { useDeleteMedia, useEventMedia, useOriginalMedia, useUploadMediaBatch } from '@/hooks/useMedia';
import { useSlowUpload } from '@/hooks/useSlowUpload';
import { useUploadFrame } from '@/hooks/useUploadFrame';
import { useMyVendorRole } from '@/hooks/useVendors';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { MediaCollection } from '@/lib/api/types';
import { canReportContent } from '@/lib/contentPermissions';
import { downloadBlob } from '@/lib/download';
import { isEventDeleted, isEventWritable, readableModuleKeys } from '@/lib/eventLifecycle';
import { formatBytes } from '@/lib/format';
import { pickGalleryFiles } from '@/lib/galleryUpload';
import { INCIDENT_MODE } from '@/lib/incident';
import { isGalleryOpenToGuests } from '@/lib/qrLinks';
import { getUploadLimits } from '@/lib/uploadLimits';
import { hasVendorCapability } from '@/lib/vendors';
import { useActiveMember } from '@/providers/EventProvider';
import { useMobileChromeActions } from '@/providers/MobileChromeProvider';

export function useGalleryScreen({ printAvailable = false }: { printAvailable?: boolean } = {}) {
    const { activeEvent, eventId, isHost } = useEventRouteContext();
    const activeMember = useActiveMember();
    const contentAccess = useContentAccess();
    const t = useTranslations('GalleryPage');
    const toErrorMessage = useApiErrorMessage();
    const router = useRouter();
    const { hideMobileTabBar, showMobileTabBar } = useMobileChromeActions();
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadNotice, setUploadNotice] = useState<string | null>(null);
    const [isUploadBusy, setIsUploadBusy] = useState(false);
    const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
    const [reportMediaId, setReportMediaId] = useState<string | null>(null);
    const [originalError, setOriginalError] = useState<string | null>(null);
    const [selectionDownloadError, setSelectionDownloadError] = useState<string | null>(null);
    const [isDownloadingSelection, setIsDownloadingSelection] = useState(false);
    const [archiveDownloadOpen, setArchiveDownloadOpen] = useState(false);
    const [memberArchiveOpen, setMemberArchiveOpen] = useState(false);
    const [deleteMediaId, setDeleteMediaId] = useState<string | null>(null);
    const [deleteFailure, setDeleteFailure] = useState<{ mediaId: string; message: string } | null>(null);
    const pendingAdvanceIndexRef = useRef<number | null>(null);

    const { album: requestedAlbum, setAlbum } = useGalleryAlbum();
    const guestMedia = useEventMedia(eventId);
    const proMedia = useEventMedia(eventId, 'PRO');
    // The tabs appear only once the event has Pro items; ?album=pro on an event without any shows the guest album.
    const showAlbumTabs = (proMedia.data?.pages[0]?.page.totalElements ?? 0) > 0;
    const album = showAlbumTabs ? requestedAlbum : 'GUEST';
    // Hosts select guest photos to download; anyone who can pick for print selects in either album (print picks spec 2026-10-23).
    const canSelect = (isHost && album === 'GUEST') || printAvailable;
    const canDownloadSelection = isHost && album === 'GUEST';
    const activeMedia = album === 'PRO' ? proMedia : guestMedia;
    const { data: mediaPages, isLoading: isLoadingMedia, fetchNextPage, hasNextPage, isFetchingNextPage } = activeMedia;
    const media = useMemo(() => mediaPages?.pages.flatMap((page) => page.content) ?? [], [mediaPages?.pages]);
    // Looked up from the list rather than held as a copy, so each refetch's fresh
    // presigned URLs reach the open viewer too.
    const selectedMedia = useMemo(() => media.find((item) => item.id === selectedMediaId) ?? null, [media, selectedMediaId]);
    const loadMoreRef = useInfiniteScrollSentinel(hasNextPage, fetchNextPage, media.length);
    const uploadMediaBatch = useUploadMediaBatch();
    const isSlowUpload = useSlowUpload(uploadMediaBatch.isPending);
    const originalMedia = useOriginalMedia();
    const deleteMedia = useDeleteMedia(eventId ?? '');
    // A host is never a vendor, so the host skips the role request.
    const vendorRole = useMyVendorRole(isHost ? null : eventId);
    const { data: appConfig } = useAppConfig();

    const galleryEnabled = readableModuleKeys(activeEvent).has('gallery');
    const isDeleted = isEventDeleted(activeEvent);
    // Guests who can open the page (see isGalleryOpenToGuests) only browse and download here; they
    // upload through posts and the QR link.
    // The Pro album has no upload, selection or archive here: vendors upload from their vendor page.
    const showUpload = isHost && !isDeleted && album === 'GUEST';
    const canUpload = !INCIDENT_MODE && Boolean(showUpload && eventId && activeMember && galleryEnabled && isEventWritable(activeEvent?.status));
    const selectedSize = useMemo(() => selectedFiles.reduce((sum, file) => sum + file.size, 0), [selectedFiles]);
    const maxArchiveSelectedItems = appConfig?.media.maxArchiveSelectedItems ?? 100;
    const maxArchivePartBytes = appConfig?.media.maxArchivePartBytes ?? 300 * 1024 * 1024;
    const gallerySelection = useGallerySelection(media, 450, maxArchiveSelectedItems);
    const selectedArchiveSize = useMemo(
        () => gallerySelection.selectedItems.reduce((sum, item) => sum + item.fileSize, 0),
        [gallerySelection.selectedItems],
    );

    const { filesPerRequest: maxFiles, imageBytes: maxImageBytes, videoBytes: maxVideoBytes } = getUploadLimits(appConfig?.media);
    const uploadLimits = useMemo(() => ({ maxFiles, maxImageBytes, maxVideoBytes }), [maxFiles, maxImageBytes, maxVideoBytes]);
    const notices = useGalleryUploadNotices(uploadLimits);
    const { control: uploadFrameControl, prepare: prepareFrame } = useUploadFrame(
        activeEvent && eventId
            ? {
                  eventId,
                  frame: activeEvent.uploadFrame,
                  title: activeEvent.title,
                  startAt: activeEvent.schedule.startAt,
                  timezone: activeEvent.schedule.timezone,
              }
            : null,
    );
    const [isFraming, setIsFraming] = useState(false);
    // Set at once, so a second Upload can't start while one is under way (state would be a render late).
    const uploadInFlight = useRef(false);
    // Every event keeps photo originals; videos are never re-encoded, so they have no separate original.
    // Pro items have no full-quality download yet (phase 2).
    const canDownloadOriginal = isHost && selectedMedia !== null && selectedMedia.mediaType !== 'VIDEO' && selectedMedia.collection !== 'PRO';
    const showArchiveDownload = isHost && galleryEnabled && album === 'GUEST';
    // Guests of an event whose plan offers it get the prebuilt archive instead; the live download
    // above stays host-only (the backend 403s it for anyone else).
    const showMemberArchive = !isHost && isGalleryOpenToGuests(activeEvent) && album === 'GUEST';
    // A host, or the member who uploaded it (the backend enforces the same rule). Deletes are not
    // plan-gated on the backend, so a file can still be cleared out after the gallery module is
    // gone — only a read-only or deleted event stops it.
    const isUploader = Boolean(activeMember && selectedMedia?.uploaderMemberId === activeMember.id);
    // A vendor deletes their own Pro items only while their Pro tools are open (the backend asks for PRO_ALBUM access).
    const canDeleteOwn = isUploader && (selectedMedia?.collection !== 'PRO' || hasVendorCapability(vendorRole.data, 'PRO_ALBUM'));
    const canDeleteMedia =
        (isHost || canDeleteOwn) &&
        selectedMedia !== null &&
        isEventWritable(activeEvent?.status) &&
        !isDeleted &&
        !contentAccess.isLocked(selectedMedia.id);
    const canReportMedia =
        selectedMedia !== null &&
        canReportContent({
            isMember: Boolean(activeMember),
            isAuthor: isUploader,
            targetTypeReportable: Boolean(appConfig?.reportTargetTypes?.includes('MEDIA')),
        });
    // Each dialog belongs to the item it was opened for: if the selection moves, the item leaves the list
    // or the action stops being allowed, it is closed and stays closed.
    const reportOpen = reportMediaId !== null && reportMediaId === selectedMedia?.id && canReportMedia;
    // Forget a dialog that can no longer show, so it doesn't come back when its item or permission does.
    if (reportMediaId !== null && !reportOpen) setReportMediaId(null);
    const confirmDeleteOpen = deleteMediaId !== null && deleteMediaId === selectedMedia?.id && canDeleteMedia;
    if (deleteMediaId !== null && !confirmDeleteOpen) setDeleteMediaId(null);
    // A delete can fail after its question closed: the next photo's question doesn't show it.
    const deleteError = deleteFailure !== null && deleteFailure.mediaId === deleteMediaId ? deleteFailure.message : null;
    // Only the guest album downloads as a selection; print picks also select in the Pro album.
    const canDownloadSelected =
        canDownloadSelection &&
        gallerySelection.selectedCount > 0 &&
        gallerySelection.selectedCount <= maxArchiveSelectedItems &&
        selectedArchiveSize <= maxArchivePartBytes &&
        !isDownloadingSelection;
    // The selection downloads as one archive part, so it shares the part's size cap.
    const selectionTooLargeHint =
        gallerySelection.selectedCount > 0 && selectedArchiveSize > maxArchivePartBytes
            ? t('selectionTooLarge', { size: formatBytes(maxArchivePartBytes) })
            : null;

    const handleFilesChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const { files, notice } = pickGalleryFiles(Array.from(event.target.files ?? []), uploadLimits);
            setSelectedFiles(files);
            setUploadNotice(notices.picked(notice));
            event.target.value = '';
        },
        [notices, uploadLimits],
    );

    const handleClearSelection = useCallback(() => {
        setSelectedFiles([]);
        setUploadNotice(null);
    }, []);

    const handleUpload = useCallback(async () => {
        if (uploadInFlight.current) return;
        if (!eventId || !activeMember || selectedFiles.length === 0 || !canUpload) return;

        uploadInFlight.current = true;
        try {
            setUploadNotice(null);
            let prepared: { files: File[]; notice: string | null } = { files: selectedFiles, notice: null };
            // Only an event with a frame goes through the framing step.
            if (uploadFrameControl) {
                setIsFraming(true);
                try {
                    prepared = await prepareFrame(selectedFiles);
                } finally {
                    setIsFraming(false);
                }
            }
            let result;
            try {
                result = await uploadMediaBatch.mutateAsync({
                    eventId,
                    files: prepared.files,
                    onBusy: setIsUploadBusy,
                });
            } catch (error) {
                setUploadNotice(notices.failed(error));
                return;
            }

            setSelectedFiles([]);
            setUploadNotice([prepared.notice, notices.uploaded(result)].filter(Boolean).join(' '));
        } finally {
            uploadInFlight.current = false;
        }
    }, [activeMember, canUpload, eventId, notices, prepareFrame, selectedFiles, uploadFrameControl, uploadMediaBatch]);

    const downloadOriginal = useCallback(async () => {
        if (!selectedMedia) return;
        setOriginalError(null);
        try {
            const result = await originalMedia.mutateAsync(selectedMedia.id);
            window.location.assign(result.url);
        } catch {
            setOriginalError(t('originalUnavailable'));
        }
    }, [originalMedia, selectedMedia, t]);

    const downloadSelectedMedia = useCallback(async () => {
        if (!canDownloadSelected || !eventId) return;
        setSelectionDownloadError(null);
        setIsDownloadingSelection(true);

        try {
            const response = await api.download(
                endpoints.events.mediaArchiveSelected(
                    eventId,
                    gallerySelection.selectedItems.map((item) => item.id),
                ),
            );
            downloadBlob(await response.blob(), `gallery-selected-${gallerySelection.selectedCount}.zip`);
            gallerySelection.exitSelectionMode();
        } catch (error) {
            setSelectionDownloadError(toErrorMessage(error, t('selectionDownloadFailed')));
        } finally {
            setIsDownloadingSelection(false);
        }
    }, [canDownloadSelected, eventId, gallerySelection, t, toErrorMessage]);

    const requestDeleteMedia = useCallback(() => {
        if (!selectedMedia || !canDeleteMedia) return;
        // As for a report: a page still loading for a pending Next must not move the selection under the question.
        pendingAdvanceIndexRef.current = null;
        setDeleteFailure(null);
        setDeleteMediaId(selectedMedia.id);
    }, [canDeleteMedia, selectedMedia]);

    const openReport = useCallback(() => {
        if (!selectedMedia) return;
        // A page still loading for a pending Next must not move the selection under the dialog.
        pendingAdvanceIndexRef.current = null;
        setReportMediaId(selectedMedia.id);
    }, [selectedMedia]);

    const closeReport = useCallback(() => {
        setReportMediaId(null);
    }, []);

    const closeDeleteConfirm = useCallback(() => {
        setDeleteMediaId(null);
    }, []);

    const confirmDeleteMedia = useCallback(async () => {
        if (!deleteMediaId) return;
        // Only this photo and its question close: a slow delete can end with another photo on screen.
        const unlessMoved = (current: string | null) => (current === deleteMediaId ? null : current);
        try {
            await deleteMedia.mutateAsync(deleteMediaId);
            setDeleteMediaId(unlessMoved);
            setSelectedMediaId(unlessMoved);
        } catch (error) {
            setDeleteFailure({ mediaId: deleteMediaId, message: toErrorMessage(error, t('deleteMediaFailed')) });
        }
    }, [deleteMedia, deleteMediaId, t, toErrorMessage]);

    const selectedMediaIndex = useMemo(() => (selectedMedia ? media.findIndex((item) => item.id === selectedMedia.id) : -1), [media, selectedMedia]);
    const hasPreviousMedia = selectedMediaIndex > 0;
    const hasNextMedia = selectedMediaIndex !== -1 && (selectedMediaIndex < media.length - 1 || hasNextPage);

    const showPreviousMedia = useCallback(() => {
        if (selectedMediaIndex <= 0) return;
        setOriginalError(null);
        setSelectedMediaId(media[selectedMediaIndex - 1].id);
    }, [media, selectedMediaIndex]);

    const showNextMedia = useCallback(() => {
        if (selectedMediaIndex === -1) return;
        if (selectedMediaIndex < media.length - 1) {
            setOriginalError(null);
            setSelectedMediaId(media[selectedMediaIndex + 1].id);
            return;
        }
        if (hasNextPage) {
            pendingAdvanceIndexRef.current = selectedMediaIndex + 1;
            fetchNextPage();
        }
    }, [fetchNextPage, hasNextPage, media, selectedMediaIndex]);

    useEffect(() => {
        const pendingIndex = pendingAdvanceIndexRef.current;
        if (pendingIndex === null) return;
        if (pendingIndex >= media.length) return;
        pendingAdvanceIndexRef.current = null;
        setOriginalError(null);
        setSelectedMediaId(media[pendingIndex].id);
    }, [media]);

    const handleMediaClick = useCallback(
        (id: string) => {
            if (gallerySelection.consumeLongPressClick()) return;
            if (canSelect && gallerySelection.selectionMode) {
                gallerySelection.toggleSelection(id);
                return;
            }
            setSelectedMediaId(id);
        },
        [canSelect, gallerySelection],
    );

    const handleMediaPointerDown = useCallback(
        (event: PointerEvent<HTMLButtonElement>, id: string) => {
            if (!canSelect) return;
            gallerySelection.startLongPressSelection(event, id);
        },
        [canSelect, gallerySelection],
    );

    const handleMediaContextMenu = useCallback((event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
    }, []);

    const handleMediaPointerEnd = useCallback(() => {
        gallerySelection.stopLongPressSelection();
    }, [gallerySelection]);

    const handleScrollToTop = useCallback(() => {
        const scrollContainer = document.querySelector('main');
        if (scrollContainer instanceof HTMLElement) {
            scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const openArchiveDownload = useCallback(() => {
        setArchiveDownloadOpen(true);
    }, []);

    const closeArchiveDownload = useCallback(() => {
        setArchiveDownloadOpen(false);
    }, []);

    const openMemberArchive = useCallback(() => {
        setMemberArchiveOpen(true);
    }, []);

    const closeMemberArchive = useCallback(() => {
        setMemberArchiveOpen(false);
    }, []);

    const enterSelectionMode = useCallback(() => {
        gallerySelection.enterSelectionMode();
        setSelectionDownloadError(null);
    }, [gallerySelection]);

    const exitSelectionMode = useCallback(() => {
        gallerySelection.exitSelectionMode();
        setSelectionDownloadError(null);
    }, [gallerySelection]);

    const selectAlbum = useCallback(
        (next: MediaCollection) => {
            if (next === album) return;
            gallerySelection.exitSelectionMode();
            setSelectedMediaId(null);
            setAlbum(next);
        },
        [album, gallerySelection, setAlbum],
    );

    const closeMedia = useCallback(() => {
        setSelectedMediaId(null);
        setOriginalError(null);
        setReportMediaId(null);
        setDeleteMediaId(null);
    }, []);

    useEffect(() => {
        if (!gallerySelection.selectionMode) {
            showMobileTabBar('gallery-selection');
            return;
        }

        hideMobileTabBar('gallery-selection');
        return () => {
            showMobileTabBar('gallery-selection');
        };
    }, [gallerySelection.selectionMode, hideMobileTabBar, showMobileTabBar]);

    return {
        activeEvent,
        eventId,
        isHost,
        isDeleted,
        galleryEnabled,
        showUpload,
        canUpload,
        showArchiveDownload,
        showMemberArchive,
        showGalleryActions: galleryEnabled && canSelect,
        canSelect,
        canDownloadSelection,
        selectedFiles,
        selectedSize,
        uploadNotice: isUploadBusy ? notices.busy : isSlowUpload ? notices.slow : uploadNotice,
        selectedMedia,
        originalError,
        selectionDownloadError,
        isDownloadingSelection,
        archiveDownloadOpen,
        memberArchiveOpen,
        album,
        showAlbumTabs,
        selectAlbum,
        media,
        isLoadingMedia,
        loadMoreRef,
        isFetchingNextPage,
        hasPreviousMedia,
        hasNextMedia,
        showPreviousMedia,
        showNextMedia,
        gallerySelection,
        uploadMediaBatch,
        isUploading: uploadMediaBatch.isPending || isFraming,
        uploadFrame: uploadFrameControl,
        originalMedia,
        canDownloadOriginal,
        canDownloadSelected,
        selectionTooLargeHint,
        canDeleteMedia,
        canReportMedia,
        reportOpen,
        openReport,
        closeReport,
        confirmDeleteOpen,
        deleteError,
        deleteMedia,
        requestDeleteMedia,
        closeDeleteConfirm,
        confirmDeleteMedia,
        maxFiles,
        handleFilesChange,
        handleClearSelection,
        handleUpload,
        downloadOriginal,
        downloadSelectedMedia,
        handleMediaClick,
        handleMediaPointerDown,
        handleMediaPointerEnd,
        handleMediaContextMenu,
        handleScrollToTop,
        openArchiveDownload,
        closeArchiveDownload,
        openMemberArchive,
        closeMemberArchive,
        enterSelectionMode,
        exitSelectionMode,
        closeMedia,
        router,
    } as const;
}
