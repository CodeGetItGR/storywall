'use client';

import { Redo2, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { DOCKED_BAR_GAP, useDockedBarClearance } from '@/hooks/useDockedBarClearance';
import { useIsHydrated } from '@/hooks/useIsHydrated';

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

// Edit mode's undo and redo while the host types on a phone (KAN-329, KAN-330): two round buttons just above the text
// bar docked over the keyboard, at the left, while the editing bar that holds them is away (FeedEditBar). Portaled to
// body, like that bar.
export function FeedEditHistory({ canUndo, canRedo, onUndo, onRedo, disabled = false }: FeedEditHistoryProps) {
    const t = useTranslations('InvitationEditor');
    const hydrated = useIsHydrated();
    const clearance = useDockedBarClearance();
    if (!hydrated || clearance === 0) return null;

    return createPortal(
        <div
            data-feed-edit-history=""
            style={{ bottom: clearance + DOCKED_BAR_GAP }}
            className="fixed left-3 z-30 flex gap-2 font-sans md:left-26"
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
