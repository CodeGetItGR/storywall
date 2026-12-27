'use client';

import { Camera, ChevronsRight, Images, Loader2, RefreshCw, Send, Sun, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { type ChangeEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, useEffect, useEffectEvent, useState } from 'react';

import { FilterNameOverlay } from '@/components/composer/FilterNameOverlay';
import { PostImageFilterPicker } from '@/components/composer/PostImageFilterPicker';
import { IncidentPausedNote } from '@/components/incident/IncidentPausedNote';
import { StoryVideo } from '@/components/story/StoryVideo';
import { MediaFileInput } from '@/components/ui/MediaFileInput';
import { Modal } from '@/components/ui/modal';
import { useStoryCameraController } from '@/hooks/useStoryCameraController';
import type { StoryComposerController } from '@/hooks/useStoryComposerController';
import { useStoryFilterSwipe } from '@/hooks/useStoryFilterSwipe';
import { useUploadAccept } from '@/hooks/useUploadAccept';
import { INCIDENT_MODE } from '@/lib/incident';
import { STORY_FILTER_PRESETS, type StoryFilterPreset } from '@/lib/story/storyFilters';
import { cn } from '@/lib/utils';

function FilterLayer({ src, alt, preset }: { src: string; alt: string; preset: StoryFilterPreset }) {
    return (
        <>
            <Image src={src} alt={alt} fill className="object-contain" style={{ filter: preset.cssFilter }} sizes="100vw" unoptimized />
            {(preset.overlays ?? []).map((overlay, overlayIndex) => (
                <div
                    key={overlayIndex}
                    className="pointer-events-none absolute inset-0"
                    style={
                        overlay.type === 'wash'
                            ? { backgroundColor: 'white', opacity: overlay.opacity }
                            : overlay.type === 'vignette'
                              ? { boxShadow: `inset 0 0 12vh rgba(0,0,0,${overlay.opacity + 0.5})` }
                              : {
                                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.4) 1px, transparent 1px)',
                                    backgroundSize: '3px 3px',
                                    opacity: overlay.opacity,
                                }
                    }
                />
            ))}
        </>
    );
}

export function StoryComposerModal({ controller }: { controller: StoryComposerController }) {
    const t = useTranslations('StoryComposer');
    const tAlt = useTranslations('ImageAlt');
    const uploadAccept = useUploadAccept();
    const [cameraActive, setCameraActive] = useState(true);
    const [showFilterSwipeCue, setShowFilterSwipeCue] = useState(true);
    // Some Android browsers can't decode a locally-picked video's blob: URL preview.
    // Track that per item and fall back to the eagerly-uploaded remote copy once ready.
    const [failedPreviewKeys, setFailedPreviewKeys] = useState<Set<string>>(new Set());
    const {
        activeItem,
        activeKey,
        addCapturedFile,
        canSubmit,
        close,
        error,
        handleLibraryChange,
        isBusy,
        isOpen,
        items,
        libraryInputRef,
        maxCaptionLength,
        maxItems,
        pickFromLibrary,
        removeItem,
        selectItem,
        setFilter,
        filterPresetIds,
        submit,
        updateCaption,
    } = controller;
    const showCamera = !activeItem || cameraActive;
    const isActiveImage = Boolean(activeItem) && !activeItem!.file.type.startsWith('video/');
    const {
        currentIndex,
        targetIndex,
        dragProgress,
        visibleName,
        handlers: filterSwipeHandlers,
        setIndex: setFilterIndex,
    } = useStoryFilterSwipe(filterPresetIds);
    const activeFilterPreset = STORY_FILTER_PRESETS[currentIndex] ?? STORY_FILTER_PRESETS[0];
    const targetFilterPreset = targetIndex !== null ? STORY_FILTER_PRESETS[targetIndex] : null;

    // A swipe applies its filter to the item on screen.
    const applySwipedFilter = useEffectEvent((index: number) => {
        if (!activeItem) return;
        const preset = STORY_FILTER_PRESETS[index];
        if (preset) setFilter(activeItem.key, preset.id);
    });

    useEffect(() => {
        applySwipedFilter(currentIndex);
    }, [currentIndex]);

    useEffect(() => {
        if (!showFilterSwipeCue) return;
        const timeout = setTimeout(() => setShowFilterSwipeCue(false), 3500);
        return () => clearTimeout(timeout);
    }, [showFilterSwipeCue]);

    // Switching items brings back that item's filter. Only the switch re-syncs,
    // not every filterId write the swipe effect above causes.
    const syncFilterIndex = useEffectEvent(() => {
        if (!activeItem) return;
        const index = STORY_FILTER_PRESETS.findIndex((preset) => preset.id === activeItem.filterId);
        if (index >= 0) setFilterIndex(index);
    });

    useEffect(() => {
        syncFilterIndex();
    }, [activeItem?.key]);

    const {
        videoRef,
        mode: cameraMode,
        isReady: isCameraReady,
        isRecording,
        error: cameraError,
        exposure,
        setExposure,
        zoomHandlers,
        setPhotoMode,
        setVideoMode,
        capture,
        switchCamera,
    } = useStoryCameraController(isOpen && showCamera, handleCapturedFile);
    const canAdd = !INCIDENT_MODE && items.length < maxItems && !isBusy;

    function handleRemoveClick(event: MouseEvent<HTMLButtonElement>) {
        const key = event.currentTarget.dataset.storyKey;
        if (key) removeItem(key);
    }
    function handleSelectClick(event: MouseEvent<HTMLButtonElement>) {
        const key = event.currentTarget.dataset.storyKey;
        if (key) selectItem(key);
    }
    function handleCaptionChange(event: ChangeEvent<HTMLTextAreaElement>) {
        updateCaption(event.target.value);
    }
    function handleExposureChange(event: ChangeEvent<HTMLInputElement>) {
        setExposure(Number(event.target.value));
    }
    function handleStoryLibraryChange(event: ChangeEvent<HTMLInputElement>) {
        const hasFiles = Boolean(event.target.files?.length);
        handleLibraryChange(event);
        if (hasFiles) setCameraActive(false);
    }
    function handleCapturedFile(file: File) {
        addCapturedFile(file);
        setShowFilterSwipeCue(true);
        setCameraActive(false);
    }
    function showCameraView() {
        setCameraActive(true);
    }
    function handlePreviewError() {
        if (!activeItem) return;
        setFailedPreviewKeys((current) => new Set(current).add(activeItem.key));
    }
    function handleFilterPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
        setShowFilterSwipeCue(false);
        filterSwipeHandlers.onPointerDown(event);
    }
    function handleStoryFilterChange(filterId: string) {
        const index = STORY_FILTER_PRESETS.findIndex((preset) => preset.id === filterId);
        if (index >= 0) setFilterIndex(index);
    }

    const activePreviewFailed = Boolean(activeItem && failedPreviewKeys.has(activeItem.key));
    const activeVideoSrc = activePreviewFailed ? activeItem?.remoteUrl : activeItem?.previewUrl;
    const activeVideoPreparing = activePreviewFailed && !activeItem?.remoteUrl;

    return (
        <Modal open={isOpen} onClose={close} size="full" closeLabel={t('close')} ariaLabel={t('title')} className="bg-black">
            <Modal.Body className="relative overflow-hidden bg-black text-white">
                <form onSubmit={submit} className="relative h-full min-h-0">
                    {activeItem && !showCamera ? (
                        <>
                            {/* Full-screen story preview */}
                            <div className="absolute inset-0 flex items-center justify-center bg-black">
                                {activeItem.file.type.startsWith('video/') ? (
                                    activeVideoPreparing ? (
                                        <div className="flex flex-col items-center gap-2 text-white/70">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                            <p className="text-xs">{t('preparingPreview')}</p>
                                        </div>
                                    ) : (
                                        <StoryVideo
                                            key={activeVideoSrc}
                                            src={activeVideoSrc!}
                                            loop
                                            muteToggle={false}
                                            onLoadError={handlePreviewError}
                                        />
                                    )
                                ) : (
                                    <div
                                        className="relative h-full w-full touch-none"
                                        {...filterSwipeHandlers}
                                        onPointerDown={handleFilterPointerDown}
                                    >
                                        <FilterLayer src={activeItem.previewUrl} alt={t('previewAlt')} preset={activeFilterPreset} />
                                        {targetFilterPreset && (
                                            <div className="absolute inset-0" style={{ opacity: dragProgress }}>
                                                <FilterLayer src={activeItem.previewUrl} alt={t('previewAlt')} preset={targetFilterPreset} />
                                            </div>
                                        )}
                                    </div>
                                )}
                                <FilterNameOverlay name={isActiveImage && visibleName ? t(`filters.${visibleName}`) : null} />
                                {/* Filter swipe cue */}
                                {isActiveImage && showFilterSwipeCue && (
                                    <div className="pointer-events-none absolute top-1/2 right-5 z-10 flex -translate-y-1/2 flex-col items-center gap-1 rounded-full bg-black/55 px-3 py-2 text-white/90 backdrop-blur-md motion-safe:animate-pulse">
                                        <ChevronsRight aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
                                        <span className="text-[10px] leading-tight font-medium whitespace-nowrap">{t('swipeRightForFilters')}</span>
                                    </div>
                                )}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/80" />
                                {(activeItem.status === 'uploading' || activeItem.status === 'processing' || activeItem.status === 'posting') && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45">
                                        <Loader2 className="h-7 w-7 animate-spin" />
                                        {activeItem.status === 'processing' && (
                                            <p className="text-xs font-semibold text-white/75">{t('processingVideo')}</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Preview toolbar */}
                            <div className="absolute top-4 right-14 left-4 z-10 flex items-center gap-2 pt-[env(safe-area-inset-top)]">
                                <button
                                    type="button"
                                    onClick={showCameraView}
                                    disabled={!canAdd}
                                    aria-label={t('camera')}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/50 backdrop-blur-md disabled:opacity-40"
                                >
                                    <Camera className="h-5 w-5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={pickFromLibrary}
                                    disabled={!canAdd}
                                    aria-label={t('library')}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/50 backdrop-blur-md disabled:opacity-40"
                                >
                                    <Images className="h-5 w-5" />
                                </button>
                                {items.length > 1 && (
                                    <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1" aria-label={t('storyList')}>
                                        {items.map((item, index) => (
                                            <button
                                                key={item.key}
                                                type="button"
                                                onClick={handleSelectClick}
                                                data-story-key={item.key}
                                                aria-label={t('selectStory', { number: index + 1 })}
                                                aria-current={item.key === activeKey}
                                                className={cn(
                                                    'relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-black ring-2 ring-white/30 transition',
                                                    item.key === activeKey && 'ring-white',
                                                )}
                                            >
                                                {item.file.type.startsWith('video/') ? (
                                                    <video
                                                        src={item.remoteUrl ?? item.previewUrl}
                                                        muted
                                                        playsInline
                                                        preload="metadata"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <Image src={item.previewUrl} alt={tAlt('photoPreview')} fill className="object-cover" sizes="36px" unoptimized />
                                                )}
                                                {item.status === 'failed' && <span className="absolute inset-x-0 bottom-0 h-1.5 bg-destructive" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={handleRemoveClick}
                                    data-story-key={activeItem.key}
                                    disabled={isBusy}
                                    aria-label={t('remove')}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/50 backdrop-blur-md disabled:opacity-40"
                                >
                                    <Trash2 className="h-4.5 w-4.5" />
                                </button>
                            </div>

                            {/* Per-story details and submit */}
                            <div className="absolute right-0 bottom-0 left-0 z-10 px-4 pt-16 pb-[max(1rem,env(safe-area-inset-bottom))]">
                                <div className="mx-auto max-w-xl space-y-2">
                                    <div className="relative">
                                        <textarea
                                            value={activeItem.caption}
                                            onChange={handleCaptionChange}
                                            disabled={isBusy}
                                            rows={1}
                                            maxLength={maxCaptionLength}
                                            aria-label={t('caption')}
                                            placeholder={t('captionPlaceholder')}
                                            className="min-h-11 w-full resize-none rounded-lg bg-black/50 px-4 py-3 pr-16 text-sm text-white backdrop-blur-md outline-none placeholder:text-white/60 focus:ring-2 focus:ring-white/60 disabled:opacity-50"
                                        />
                                        <span className="absolute right-3 bottom-2 text-[10px] text-white/50">
                                            {activeItem.caption.length}/{maxCaptionLength}
                                        </span>
                                    </div>
                                    {/* Filter tray */}
                                    {isActiveImage && (
                                        <PostImageFilterPicker image={activeItem} onFilterChange={handleStoryFilterChange} variant="overlay" />
                                    )}
                                    {(activeItem.error || error) && (
                                        <p className="rounded-md bg-black/55 px-3 py-2 text-xs text-red-200 backdrop-blur-md">
                                            {activeItem.error ?? error}
                                        </p>
                                    )}
                                    <IncidentPausedNote className="rounded-md bg-black/55 px-3 py-2 text-amber-200 backdrop-blur-md" />
                                    <button
                                        type="submit"
                                        disabled={!canSubmit}
                                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-white bg-gradient-brand disabled:opacity-40"
                                    >
                                        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                        {isBusy ? t('posting') : t('post', { count: items.length })}
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            {/* Live camera viewfinder */}
                            <video
                                ref={videoRef}
                                muted
                                playsInline
                                autoPlay
                                className="absolute inset-0 h-full w-full touch-none object-contain"
                                aria-label={t('cameraPreview')}
                                {...zoomHandlers}
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65" />

                            {/* Brightness control */}
                            {exposure && (
                                <div className="absolute top-1/2 right-4 z-10 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full bg-black/45 px-2 py-3 backdrop-blur-md">
                                    <Sun className="h-4 w-4 text-white/80" aria-hidden="true" />
                                    <input
                                        type="range"
                                        min={exposure.min}
                                        max={exposure.max}
                                        step={exposure.step}
                                        value={exposure.value}
                                        onChange={handleExposureChange}
                                        aria-label={t('brightness')}
                                        className="h-28 w-1.5 accent-white"
                                        style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                                    />
                                </div>
                            )}

                            {/* Camera fallback */}
                            {cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
                                    <Camera className="h-9 w-9 text-white/60" />
                                    <p className="mt-3 max-w-xs text-sm text-white/85">
                                        {t(cameraError === 'permission' ? 'cameraPermission' : 'cameraUnavailable')}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={pickFromLibrary}
                                        className="mt-5 flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black"
                                    >
                                        <Images className="h-4 w-4" />
                                        {t('openLibrary')}
                                    </button>
                                </div>
                            )}

                            {/* Camera controls */}
                            {!cameraError && (
                                <div className="absolute right-0 bottom-0 left-0 z-10 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                                    <div className="mb-5 flex items-center justify-center gap-5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={setPhotoMode}
                                            className={cameraMode === 'photo' ? 'text-white' : 'text-white/50'}
                                        >
                                            {t('photoMode')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={setVideoMode}
                                            className={cameraMode === 'video' ? 'text-white' : 'text-white/50'}
                                        >
                                            {t('videoMode')}
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-3 items-center px-8">
                                        <button
                                            type="button"
                                            onClick={pickFromLibrary}
                                            aria-label={t('library')}
                                            className="flex h-11 w-11 items-center justify-center justify-self-start rounded-full bg-black/45 backdrop-blur-md"
                                        >
                                            <Images className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={capture}
                                            disabled={!isCameraReady}
                                            aria-label={
                                                isRecording ? t('stopRecording') : cameraMode === 'photo' ? t('capturePhoto') : t('startRecording')
                                            }
                                            className={cn(
                                                'flex h-19 w-19 items-center justify-center justify-self-center rounded-full border-4 border-white bg-white/20 transition disabled:opacity-40',
                                                isRecording && 'border-red-500 bg-red-500/25',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'h-15 w-15 rounded-full bg-white transition-all',
                                                    cameraMode === 'video' && 'h-11 w-11 bg-red-500',
                                                    isRecording && 'h-7 w-7 rounded-md',
                                                )}
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={switchCamera}
                                            aria-label={t('switchCamera')}
                                            className="flex h-11 w-11 items-center justify-center justify-self-end rounded-full bg-black/45 backdrop-blur-md"
                                        >
                                            <RefreshCw className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                    <MediaFileInput
                        ref={libraryInputRef}
                        accept={uploadAccept.media}
                        multiple
                        className="sr-only"
                        onChange={handleStoryLibraryChange}
                        tabIndex={-1}
                    />
                </form>
            </Modal.Body>
        </Modal>
    );
}
