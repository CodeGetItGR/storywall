'use client';

import { CircleHelp, Eye, Loader2, Save, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode, Ref } from 'react';

import { EditorSaveStatus } from '@/components/saveMyDate/editor/EditorSaveStatus';
import type { FeedEditSource } from '@/lib/feedEditSource';
import type { SaveStatus } from '@/lib/invitation/draftAutosave';
import { cn } from '@/lib/utils';

type FeedEditRowProps = {
    saving: boolean;
    failed: boolean;
    // The save failed on an unpaid event's photo limit.
    photoLimit?: boolean;
    // Showing the feed as guests will see it.
    previewing: boolean;
    onPreview: () => void;
    onCancel: () => void;
    onSave: () => void;
    // Absent: no "?" (an admin editing a theme). Starts the feed editor's tour (KAN-339).
    onTour?: () => void;
    // The Invitation | Social Feed switch; null where the event has none.
    modeSwitch?: ReactNode;
    // One more button in its place (an admin's theme, which has no switch): FEED_EDIT_ROW_BUTTON.
    action?: ReactNode;
    cancelRef?: Ref<HTMLButtonElement>;
    // Its own box, to measure.
    ref?: Ref<HTMLDivElement>;
    // It saves by itself (FeedEditSource.autosave): the row says how that goes, in place of Save and Cancel.
    autosave?: FeedEditSource['autosave'];
};

// Smaller and tighter on phones, so all of it fits at 360 in Greek: under 400 px Cancel shows only its ✕. While saving, Save keeps
// its label and its icon spins, so the row never changes width.
// Each has a 40 px tap area.
const SHAPE =
    'relative inline-flex h-8 items-center rounded-full text-[12.5px] whitespace-nowrap before:absolute before:-inset-y-1 before:inset-x-0 disabled:opacity-60 sm:h-9 sm:text-sm';
const SHADOW = 'shadow-[0_2px_8px_rgba(36,31,26,0.14)]';
export const FEED_EDIT_ROW_BUTTON = cn(SHAPE, SHADOW, 'gap-1 border border-[#ffcfa6] bg-white px-2 font-medium text-ink sm:gap-1.5 sm:px-3.5');
const ICON = 'h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4';

// EditorSaveStatus is empty for these two: the row's alert and the conflict dialog say them.
const STATUS_SHOWN_BELOW: SaveStatus[] = ['error', 'conflict'];

// Edit mode's top row (owner's mockup, 2026-12-21): Save, Cancel, the tour's "?" and the preview eye, then the switch at
// the right. It stays at the top of the screen while the page scrolls; taps between its buttons reach the page. The save
// error sits under it.
export function FeedEditRow({
    saving,
    failed,
    photoLimit = false,
    previewing,
    onPreview,
    onCancel,
    onSave,
    onTour,
    modeSwitch,
    action,
    cancelRef,
    autosave,
    ref,
}: FeedEditRowProps) {
    const t = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const previewLabel = previewing ? tFeed('edit') : t('preview');
    const tourLabel = t('tour.help');

    return (
        <div
            ref={ref}
            className="pointer-events-none sticky top-0 z-30 flex flex-col gap-2 px-3 py-3 font-sans *:pointer-events-auto sm:px-4"
        >
            {/* Actions */}
            <div className="pointer-events-none! flex items-center justify-between gap-2 *:pointer-events-auto">
                <div className="flex gap-1 sm:gap-2">
                    {autosave ? (
                        /* Saved state */
                        <div
                            className={cn(
                                SHAPE,
                                SHADOW,
                                'bg-white px-1.5 [--smd-editor-muted:var(--color-ink-muted)] sm:px-2.5',
                                STATUS_SHOWN_BELOW.includes(autosave.status) && 'hidden',
                            )}
                        >
                            <EditorSaveStatus status={autosave.status} />
                        </div>
                    ) : (
                        <>
                            {/* Save */}
                            <button
                                type="button"
                                onClick={onSave}
                                disabled={saving}
                                aria-busy={saving}
                                className={FEED_EDIT_ROW_BUTTON}
                                data-editor-tour="save"
                            >
                                {saving ? (
                                    <Loader2 className={cn(ICON, 'animate-spin text-[#17917f]')} aria-hidden="true" />
                                ) : (
                                    <Save className={cn(ICON, 'text-[#17917f]')} aria-hidden="true" />
                                )}
                                {t('save')}
                            </button>
                            {/* Cancel */}
                            <button
                                ref={cancelRef}
                                type="button"
                                onClick={onCancel}
                                disabled={saving}
                                title={t('cancel')}
                                className={cn(FEED_EDIT_ROW_BUTTON, 'max-[399px]:w-8 max-[399px]:justify-center max-[399px]:px-0')}
                            >
                                <X className={ICON} aria-hidden="true" />
                                <span className="max-[399px]:sr-only">{t('cancel')}</span>
                            </button>
                        </>
                    )}
                    {/* Tour. It keeps its place while previewing, so the eye stays under the finger. */}
                    {onTour && (
                        <button
                            type="button"
                            onClick={onTour}
                            disabled={saving || previewing}
                            aria-label={tourLabel}
                            title={tourLabel}
                            className={cn(SHAPE, SHADOW, 'w-8 justify-center bg-white text-ink sm:w-9', previewing && 'invisible')}
                        >
                            <CircleHelp className={ICON} aria-hidden="true" />
                        </button>
                    )}
                    {/* Preview */}
                    <button
                        type="button"
                        onClick={onPreview}
                        disabled={saving}
                        aria-pressed={previewing}
                        data-editor-tour="preview"
                        aria-label={previewLabel}
                        title={previewLabel}
                        className={cn(SHAPE, SHADOW, 'w-8 justify-center sm:w-9', previewing ? 'bg-ink text-white' : 'bg-white text-ink')}
                    >
                        <Eye className={ICON} aria-hidden="true" />
                    </button>
                </div>

                {/* Invitation | Social Feed */}
                {modeSwitch}

                {/* Another button */}
                {autosave && action ? <div data-editor-tour="publish">{action}</div> : action}
            </div>

            {/* Not saved */}
            {autosave?.status === 'error' && (
                <div role="alert" className="flex items-center gap-3 self-start rounded-xl bg-background/95 px-3 py-2 text-sm text-destructive shadow-sm">
                    {t('notSaved')}
                    <button type="button" onClick={autosave.retry} className="min-h-8 font-semibold text-ink underline underline-offset-2">
                        {t('retry')}
                    </button>
                </div>
            )}

            {/* Save error */}
            {failed && (
                <div role="alert" className="self-start rounded-xl bg-background/95 px-3 py-2 text-sm text-destructive shadow-sm">
                    {photoLimit ? t('photos.errors.draftFull') : tFeed('saveFailed')}
                </div>
            )}
        </div>
    );
}
