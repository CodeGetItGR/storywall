'use client';

import { Camera, Download, Images, MousePointer2, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { GalleryArchiveDownloadModal } from '@/components/gallery/GalleryArchiveDownloadModal';
import { GalleryFrameRow } from '@/components/gallery/GalleryFrameRow';
import { GalleryFrameSheet } from '@/components/gallery/GalleryFrameSheet';
import { GalleryMediaGrid } from '@/components/gallery/GalleryMediaGrid';
import { GallerySelectionActions } from '@/components/gallery/GallerySelectionActions';
import { GallerySelectionBar } from '@/components/gallery/GallerySelectionBar';
import { GalleryUploadSection } from '@/components/gallery/GalleryUploadSection';
import { GalleryViewer } from '@/components/gallery/GalleryViewer';
import { MemberArchiveModal } from '@/components/gallery/MemberArchiveModal';
import { PrintPill } from '@/components/gallery/print/PrintPill';
import { PrintSheet } from '@/components/gallery/print/PrintSheet';
import { LiteHomeHeader } from '@/components/liteHome/LiteHomeHeader';
import { ReportTargetModal } from '@/components/reports/ReportTargetModal';
import { useEventRouteContext } from '@/components/routing/EventRouteGate';
import { ModuleNotice } from '@/components/tools/ModuleNotice';
import { ModulePageShell } from '@/components/tools/ModulePageShell';
import { Button } from '@/components/ui/button';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { SubTabs } from '@/components/ui/SubTabs';
import { useGalleryFrameSetting } from '@/hooks/useGalleryFrameSetting';
import { useGalleryPrint, usePrintAvailability } from '@/hooks/useGalleryPrint';
import { useGalleryScreen } from '@/hooks/useGalleryScreen';
import { useLiteHome } from '@/hooks/useLiteHome';
import { useActiveModuleCopy } from '@/hooks/useModuleCopy';
import { formatDate } from '@/lib/datetime';
import { isMemberArchiveEnabled } from '@/lib/qrLinks';
import { routes } from '@/lib/routes';

export function GalleryScreen() {
    const t = useTranslations('GalleryPage');
    const tVendors = useTranslations('Vendors.gallery');
    const galleryCopy = useActiveModuleCopy('gallery');
    const locale = useLocale();
    const { eventId: routeEventId, isHost: isRouteHost } = useEventRouteContext();
    const printAvailability = usePrintAvailability(routeEventId, isRouteHost);
    const {
        activeEvent,
        eventId,
        isHost,
        isDeleted,
        galleryEnabled,
        album,
        showAlbumTabs,
        selectAlbum,
        showUpload,
        canUpload,
        showArchiveDownload,
        showMemberArchive,
        showGalleryActions,
        canSelect,
        canDownloadSelection,
        selectedFiles,
        selectedSize,
        uploadNotice,
        selectedMedia,
        originalError,
        selectionDownloadError,
        isDownloadingSelection,
        archiveDownloadOpen,
        memberArchiveOpen,
        media,
        isLoadingMedia,
        loadMoreRef,
        isFetchingNextPage,
        hasPreviousMedia,
        hasNextMedia,
        showPreviousMedia,
        showNextMedia,
        gallerySelection,
        isUploading,
        uploadFrame,
        originalMedia,
        canDownloadOriginal,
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
        canDownloadSelected,
        selectionTooLargeHint,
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
    } = useGalleryScreen({ printAvailable: printAvailability.available });
    const frameSetting = useGalleryFrameSetting(activeEvent, isHost);
    const print = useGalleryPrint({
        eventId: routeEventId,
        isHost: isRouteHost,
        available: printAvailability.available,
        photographers: printAvailability.photographers,
        media,
        selectedIds: gallerySelection.selectedIds,
        viewerMedia: selectedMedia,
        onAdded: exitSelectionMode,
    });
    // On a lite event this page is the home; its quick actions offer the archive download while there is media.
    const liteHome = useLiteHome('gallery', { onDownload: showArchiveDownload && media.length > 0 ? openArchiveDownload : undefined });
    const deletionDate = activeEvent?.deletionScheduledFor ? formatDate(locale, activeEvent.deletionScheduledFor, { dateStyle: 'long' }) : null;

    return (
        <ModulePageShell
            maxWidth="5xl"
            title={galleryCopy.name}
            icon={Images}
            iconClassName="text-cyan-600"
            {...(liteHome.isHome
                ? { header: <LiteHomeHeader home={liteHome} /> }
                : { backLabel: t('backToTools'), backHref: isDeleted ? routes.events.manage(eventId) : routes.events.feed(eventId) })}
            subtitle={liteHome.isHome ? undefined : isHost ? t('hostSubtitle') : galleryCopy.description}
            notice={
                <>
                    {!galleryEnabled && <ModuleNotice>{t('moduleUnavailable')}</ModuleNotice>}
                    {isDeleted && deletionDate && <ModuleNotice tone="warning">{t('deletedReadOnly', { date: deletionDate })}</ModuleNotice>}
                </>
            }
        >
            {/* Album tabs */}
            {showAlbumTabs && (
                <SubTabs
                    className="mb-4"
                    tabs={[
                        { key: 'GUEST', label: tVendors('guests'), icon: Users },
                        { key: 'PRO', label: tVendors('pro'), icon: Camera },
                    ]}
                    active={album}
                    onSelectAction={selectAlbum}
                />
            )}

            {/* Upload */}
            {showUpload && (
                <GalleryUploadSection
                    canUpload={canUpload}
                    selectedFiles={selectedFiles}
                    selectedSize={selectedSize}
                    uploadNotice={uploadNotice}
                    showMemberArchiveNote={isMemberArchiveEnabled(activeEvent?.modules)}
                    maxFiles={maxFiles}
                    isUploading={isUploading}
                    frame={uploadFrame}
                    onFilesChange={handleFilesChange}
                    onClearSelection={handleClearSelection}
                    onUpload={handleUpload}
                />
            )}

            {/* Photo frame */}
            {showUpload && frameSetting && (
                <>
                    <GalleryFrameRow setting={frameSetting} />
                    <GalleryFrameSheet setting={frameSetting} />
                </>
            )}

            <section className={'mb-5'}>
                {showGalleryActions ? (
                    <div className="flex items-center gap-2">
                        {/* Header actions */}
                        {gallerySelection.selectionMode ? (
                            <GallerySelectionActions
                                selectedCount={gallerySelection.selectedCount}
                                mediaCount={media.length}
                                canDownloadSelected={canDownloadSelected}
                                downloadHint={selectionTooLargeHint}
                                canDownload={canDownloadSelection}
                                onPrintSelected={print.available ? print.addSelected : undefined}
                                isPrinting={print.isAdding}
                                onSelectAll={gallerySelection.selectAll}
                                onDownloadSelected={downloadSelectedMedia}
                                onExitSelection={exitSelectionMode}
                            />
                        ) : (
                            <div className={'flex w-full justify-between gap-2'}>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={enterSelectionMode}
                                    disabled={!media.length}
                                    className="rounded-full border-border bg-background px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                                >
                                    <MousePointer2 className="h-3.5 w-3.5" />
                                    {t('selectPhotos')}
                                </Button>
                                <div className="flex gap-2">
                                    {print.showPill && <PrintPill count={print.pickCount} onOpenAction={print.openSheet} />}
                                    {/* On a lite home, Download all is a quick action instead */}
                                    {showArchiveDownload && !liteHome.isHome && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={openArchiveDownload}
                                            disabled={!media.length}
                                            className="inline-flex rounded-full border-border bg-background px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                                        >
                                            <Download className="h-3.5 w-3.5" />
                                            {t('downloadGallery')}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                ) : showMemberArchive ? (
                    // Not disabled on an empty list: the archive may hold items this page has not loaded.
                    <div className="flex w-full justify-end">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={openMemberArchive}
                            className="inline-flex rounded-full border-border bg-background px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                            <Download className="h-3.5 w-3.5" />
                            {t('downloadGallery')}
                        </Button>
                    </div>
                ) : undefined}
            </section>

            {/* Selection bar */}
            {canSelect && (
                <GallerySelectionBar
                    visible={gallerySelection.selectionMode}
                    selectedCount={gallerySelection.selectedCount}
                    mediaCount={media.length}
                    canDownloadSelected={canDownloadSelected}
                    downloadHint={selectionTooLargeHint}
                    isDownloadingSelection={isDownloadingSelection}
                    canDownload={canDownloadSelection}
                    onPrintSelected={print.available ? print.addSelected : undefined}
                    isPrinting={print.isAdding}
                    onSelectAll={gallerySelection.selectAll}
                    onDownloadSelected={downloadSelectedMedia}
                    onExitSelection={exitSelectionMode}
                    onScrollToTop={handleScrollToTop}
                />
            )}

            {/* Gallery */}
            {selectionDownloadError && <p className="mb-3 text-xs text-rose-600">{selectionDownloadError}</p>}
            {/* Print notice — the status region stays mounted so a new message is announced */}
            <div role="status">
                {!print.sheetOpen && !print.error && print.notice && <p className="mb-3 text-xs text-ink-muted">{print.notice}</p>}
            </div>
            {!print.sheetOpen && print.error && (
                <p role="alert" className="mb-3 text-xs text-rose-600">
                    {print.error}
                </p>
            )}
            <GalleryMediaGrid
                isLoading={isLoadingMedia}
                isFetchingNextPage={isFetchingNextPage}
                items={media}
                selectedIds={gallerySelection.selectedIds}
                selectionMode={gallerySelection.selectionMode}
                printedIds={print.available ? print.pickedIds : undefined}
                loadMoreRef={loadMoreRef}
                onMediaClick={handleMediaClick}
                onMediaPointerDown={handleMediaPointerDown}
                onMediaPointerEnd={handleMediaPointerEnd}
                onMediaContextMenu={handleMediaContextMenu}
            />

            {/* Floating actions spacer — keeps the last row clear of the lg+ floating selection bar */}
            {gallerySelection.selectionMode && <div aria-hidden className="hidden h-28 lg:block" />}

            {/* Viewer */}
            <GalleryViewer
                media={selectedMedia}
                canDownloadOriginal={canDownloadOriginal}
                canDelete={canDeleteMedia}
                canReport={canReportMedia}
                reportOpen={reportOpen}
                deleteOpen={confirmDeleteOpen}
                originalError={originalError}
                isDownloadingOriginal={originalMedia.isPending}
                printToggle={print.viewerToggle}
                hasPrevious={hasPreviousMedia}
                hasNext={hasNextMedia}
                onClose={closeMedia}
                onDownloadOriginal={downloadOriginal}
                onDelete={requestDeleteMedia}
                onReport={openReport}
                onPrevious={showPreviousMedia}
                onNext={showNextMedia}
            >
                {/* Media report */}
                {selectedMedia && canReportMedia && (
                    <ReportTargetModal
                        eventId={selectedMedia.eventId}
                        targetType="MEDIA"
                        targetId={selectedMedia.id}
                        open={reportOpen}
                        layer="overStory"
                        onCloseAction={closeReport}
                    />
                )}

                {/* Media delete confirmation */}
                <ConfirmActionModal
                    open={confirmDeleteOpen}
                    onCloseAction={closeDeleteConfirm}
                    onConfirmAction={confirmDeleteMedia}
                    title={t('deleteMediaConfirmTitle')}
                    body={
                        <>
                            {t('deleteMediaConfirmBody')}
                            {deleteError && <span className="mt-1 block text-destructive">{deleteError}</span>}
                        </>
                    }
                    confirmLabel={t('deleteMedia')}
                    cancelLabel={t('cancelDelete')}
                    isConfirming={deleteMedia.isPending}
                />
            </GalleryViewer>

            {/* Prints */}
            {print.available && (
                <PrintSheet
                    open={print.sheetOpen}
                    photographers={print.photographers}
                    photographer={print.photographer}
                    items={print.items}
                    totals={print.totals}
                    error={print.error}
                    isLoading={print.isLoadingList}
                    loadFailed={print.listFailed}
                    onSelectPhotographerAction={print.selectPhotographer}
                    onUpdateItemAction={print.updateItem}
                    onRemoveItemAction={print.deleteItem}
                    onCloseAction={print.closeSheet}
                />
            )}

            {/* Archive download */}
            {showArchiveDownload && eventId && (
                <GalleryArchiveDownloadModal eventId={eventId} open={archiveDownloadOpen} onClose={closeArchiveDownload} />
            )}
            {showMemberArchive && eventId && (
                // Keyed on open so each opening starts clean (no error left over from the last visit).
                <MemberArchiveModal
                    key={memberArchiveOpen ? 'open' : 'closed'}
                    eventId={eventId}
                    open={memberArchiveOpen}
                    onClose={closeMemberArchive}
                />
            )}
        </ModulePageShell>
    );
}
