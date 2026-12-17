'use client';

import { CircleHelp, Eye, Loader2, Palette, Save, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Ref } from 'react';

import { cn } from '@/lib/utils';

type FeedEditRowProps = {
    saving: boolean;
    failed: boolean;
    // Absent: no Theme button (an event without Save my date, plan 8).
    onTheme?: () => void;
    // Showing the feed as guests will see it.
    previewing: boolean;
    onPreview: () => void;
    onCancel: () => void;
    onSave: () => void;
    // Absent: no "?" (an admin editing a theme). Starts the feed editor's tour (KAN-339).
    onTour?: () => void;
    cancelRef?: Ref<HTMLButtonElement>;
};

// Smaller and tighter on phones, so all five fit at 360 in Greek: under 384 px Cancel shows only its ✕. While saving, Save keeps
// its label and its icon spins, so the row never changes width.
// Each has a 40 px tap area.
const SHAPE =
    'relative inline-flex h-8 items-center rounded-full text-[12.5px] whitespace-nowrap before:absolute before:-inset-y-1 before:inset-x-0 disabled:opacity-60 sm:h-9 sm:text-sm';
const SHADOW = 'shadow-[0_2px_8px_rgba(36,31,26,0.14)]';
const BUTTON = cn(SHAPE, SHADOW, 'gap-1 px-2 sm:gap-1.5 sm:px-3.5');
const PLAIN = cn(BUTTON, 'border border-[#ffcfa6] bg-white font-medium text-ink');
const ICON = 'h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4';

// Edit mode's Theme, preview eye, tour "?", Cancel and Save (mockup 2026-11-24): a row under the cover, the save error under it,
// then a dashed line across the page.
export function FeedEditRow({ saving, failed, onTheme, previewing, onPreview, onCancel, onSave, onTour, cancelRef }: FeedEditRowProps) {
    const t = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const previewLabel = previewing ? tFeed('edit') : t('preview');
    const tourLabel = t('tour.help');

    return (
        <div className="flex flex-col gap-2 border-b border-dashed border-(--page-ink-muted,rgb(0_0_0/0.15)) px-3 pt-3 pb-4 font-sans sm:px-4">
            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-2 sm:gap-x-2">
                {/* Theme, preview and tour. Theme keeps its place while previewing, so the eye stays under the finger. */}
                <div className="flex gap-1 sm:gap-2">
                    {onTheme && (
                        <button
                            type="button"
                            onClick={onTheme}
                            disabled={saving}
                            data-editor-tour="themes"
                            className={cn(
                                BUTTON,
                                'font-semibold text-white transition-opacity bg-gradient-brand hover:opacity-90',
                                previewing && 'invisible',
                            )}
                        >
                            <Palette className={ICON} aria-hidden="true" />
                            {tFeed('themes')}
                        </button>
                    )}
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
                </div>

                {/* Cancel and Save */}
                <div className="ml-auto flex gap-1 sm:gap-2">
                    <button
                        ref={cancelRef}
                        type="button"
                        onClick={onCancel}
                        disabled={saving}
                        title={t('cancel')}
                        className={cn(PLAIN, 'max-[383px]:w-8 max-[383px]:justify-center max-[383px]:px-0')}
                    >
                        <X className={ICON} aria-hidden="true" />
                        <span className="max-[383px]:sr-only">{t('cancel')}</span>
                    </button>
                    <button type="button" onClick={onSave} disabled={saving} aria-busy={saving} className={PLAIN} data-editor-tour="save">
                        {saving ? (
                            <Loader2 className={cn(ICON, 'animate-spin text-[#17917f]')} aria-hidden="true" />
                        ) : (
                            <Save className={cn(ICON, 'text-[#17917f]')} aria-hidden="true" />
                        )}
                        {t('save')}
                    </button>
                </div>
            </div>

            {/* Save error */}
            {failed && (
                <div role="alert" className="self-end rounded-xl bg-background/95 px-3 py-2 text-right text-sm text-destructive shadow-sm">
                    {tFeed('saveFailed')}
                </div>
            )}
        </div>
    );
}
