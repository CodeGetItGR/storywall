'use client';

import { Redo2, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { DOCKED_BAR_GAP, useDockedBarClearance } from '@/hooks/useDockedBarClearance';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import { cn } from '@/lib/utils';

type FeedEditHistoryProps = {
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    // While saving: both stay, greyed.
    disabled?: boolean;
};

const ROUND =
    'inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink shadow-[0_2px_8px_rgba(36,31,26,0.18)] transition-opacity disabled:opacity-40';

// Edit mode's undo and redo (KAN-329): two round buttons fixed to the bottom-left of the screen, wherever the page
// scrolls. Above the phone's tab bar while it shows, clear of the desktop nav rail. Portaled to body: the app shell's
// <main> is transformed on desktop, which would otherwise capture position: fixed and scroll them with the page.
// While the host types on a phone they float just above the text bar docked over the keyboard (KAN-330).
export function FeedEditHistory({ canUndo, canRedo, onUndo, onRedo, disabled = false }: FeedEditHistoryProps) {
    const t = useTranslations('InvitationEditor');
    const hydrated = useIsHydrated();
    const clearance = useDockedBarClearance();
    if (!hydrated) return null;

    return createPortal(
        <div
            data-feed-edit-history=""
            style={clearance > 0 ? { bottom: clearance + DOCKED_BAR_GAP } : undefined}
            className={cn(
                'fixed bottom-[calc(var(--tab-bar-h)+0.75rem)] left-3 z-30 flex gap-2 font-sans',
                // The feed's invitation keeps the tab bar away.
                '[body:has([data-tab-bar-away])_&]:bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]',
                'md:bottom-6 md:left-26',
            )}
        >
            <button type="button" onClick={onUndo} disabled={disabled || !canUndo} aria-label={t('undo')} title={t('undo')} className={ROUND}>
                <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={onRedo} disabled={disabled || !canRedo} aria-label={t('redo')} title={t('redo')} className={ROUND}>
                <Redo2 className="h-4 w-4" aria-hidden="true" />
            </button>
        </div>,
        document.body,
    );
}
