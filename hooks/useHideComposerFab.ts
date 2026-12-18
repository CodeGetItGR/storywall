'use client';

import { useEffect } from 'react';

import { useMobileChromeActions } from '@/providers/MobileChromeProvider';

// active: hide it only while true.
export function useHideComposerFab(reason: string, active = true) {
    const { hideComposerFab, showComposerFab } = useMobileChromeActions();

    useEffect(() => {
        if (!active) return;
        hideComposerFab(reason);
        return () => showComposerFab(reason);
    }, [active, hideComposerFab, reason, showComposerFab]);
}
