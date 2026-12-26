'use client';

import { useCallback, useEffect, useState } from 'react';

import { keyboardAfter, keyboardClosed, type KeyboardSeen, shownPageSize } from '@/lib/visualViewport';

// Whether the phone keyboard is open: less of the page shows than when `note` was last called, as a field gets the cursor
// and before the keyboard comes. It covers the page on an iPhone and makes it shorter on Android
// (interactiveWidget, lib/rootMetadata.ts), so what is seen of the page is the one thing that changes on both.
export function useKeyboardOpen() {
    const [seen, setSeen] = useState<KeyboardSeen | null>(null);
    const note = useCallback(() => setSeen(keyboardClosed(shownPageSize())), []);

    useEffect(() => {
        const look = () => setSeen((before) => before && keyboardAfter(before, shownPageSize()));
        const viewport = window.visualViewport;
        viewport?.addEventListener('resize', look);
        window.addEventListener('resize', look);
        return () => {
            viewport?.removeEventListener('resize', look);
            window.removeEventListener('resize', look);
        };
    }, []);

    return { open: seen?.open ?? false, note };
}
