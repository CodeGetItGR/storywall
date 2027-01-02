'use client';

import { type LucideIcon, Palette, Plus, Redo2, Settings, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND, BAR_SPACER, BAR_WRAPPER, barNavClass } from '@/components/feed/phase/barStyles';
import { useDockedBarClearance } from '@/hooks/useDockedBarClearance';
import type { ElementSpan } from '@/hooks/useElementSpan';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import { cn } from '@/lib/utils';

export type FeedEditBarProps = {
    // The feed column the bar is centred on; null draws it across the screen.
    span: ElementSpan | null;
    // null: no block is selected, or the selected one has nothing to set.
    onSettings: (() => void) | null;
    // Absent on an admin's theme, which has no theme to pick.
    onThemes?: () => void;
    // null: the page is full.
    onAdd: (() => void) | null;
    // null: nothing to undo or redo.
    onUndo: (() => void) | null;
    onRedo: (() => void) | null;
    // While saving: all stay, greyed.
    disabled?: boolean;
};

// Edit mode's bar, in the phone bar's place and look, and the same on desktop: the selected block's settings · Themes ·
// + · undo · redo. Portaled to body: the app shell's <main> is transformed on desktop, which would capture
// position: fixed. Away while the host types on a phone, when a text bar or the keyboard covers its place
// (FeedEditHistory then floats above it).
export function FeedEditBar({ span, onSettings, onThemes, onAdd, onUndo, onRedo, disabled = false }: FeedEditBarProps) {
    const t = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const hydrated = useIsHydrated();
    const hidden = useDockedBarClearance() > 0;
    if (!hydrated) return null;

    return createPortal(
        <div
            data-feed-edit-bar=""
            style={span ? { left: span.left, width: span.width } : undefined}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center"
        >
            <div className={cn('w-full max-w-lg', hidden ? 'pointer-events-none' : 'pointer-events-auto', BAR_WRAPPER)}>
                <nav aria-label={tFeed('bar')} aria-hidden={hidden} inert={hidden} className={barNavClass(hidden)}>
                    {/* Selected block's settings */}
                    <BarButton Icon={Settings} label={t('sectionSettings.open')} onClick={onSettings} disabled={disabled} tour="feedSettings" />

                    {/* Themes */}
                    {onThemes ? (
                        <BarButton Icon={Palette} label={tFeed('themes')} onClick={onThemes} disabled={disabled} tour="themes" />
                    ) : (
                        <span aria-hidden="true" className={BAR_SPACER} />
                    )}

                    {/* Add section */}
                    <span className={BAR_RAISED_SLOT}>
                        <button
                            type="button"
                            onClick={onAdd ?? undefined}
                            disabled={disabled || !onAdd}
                            aria-label={t('sections.add')}
                            title={t('sections.add')}
                            data-editor-tour="feedAdd"
                            className={cn(BAR_RAISED, 'disabled:opacity-60')}
                        >
                            <Plus className="size-7" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                    </span>

                    {/* Undo and redo */}
                    <BarButton Icon={Undo2} label={t('undo')} onClick={onUndo} disabled={disabled} />
                    <BarButton Icon={Redo2} label={t('redo')} onClick={onRedo} disabled={disabled} />
                </nav>
            </div>
        </div>,
        document.body,
    );
}

type BarButtonProps = { Icon: LucideIcon; label: string; onClick: (() => void) | null; disabled: boolean; tour?: string };

function BarButton({ Icon, label, onClick, disabled, tour }: BarButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick ?? undefined}
            disabled={disabled || !onClick}
            aria-label={label}
            title={label}
            data-editor-tour={tour}
            className={cn(BAR_ROUND, 'text-ink disabled:opacity-35 disabled:hover:bg-transparent')}
        >
            <Icon className="size-5.5" aria-hidden="true" />
        </button>
    );
}
