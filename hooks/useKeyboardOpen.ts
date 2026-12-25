'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';

import { shownPageSize } from '@/lib/visualViewport';

// The least height a phone keyboard takes; a browser's own bars coming and going take less.
const KEYBOARD_MIN_HEIGHT = 120;

function subscribe(onChange: () => void) {
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', onChange);
    window.addEventListener('resize', onChange);
    return () => {
        viewport?.removeEventListener('resize', onChange);
        window.removeEventListener('resize', onChange);
    };
}

const onServer = () => false;

// Whether the phone keyboard is open: less of the page shows than when `note` was last called, as a field gets the cursor
// and before the keyboard comes. It covers the page on an iPhone and makes it shorter on Android
// (interactiveWidget, lib/rootMetadata.ts), so what is seen of the page is the one thing that changes on both.
export function useKeyboardOpen() {
    const [before, setBefore] = useState<{ width: number; height: number } | null>(null);
    const note = useCallback(() => setBefore(shownPageSize()), []);
    const isOpen = useCallback(() => {
        const now = shownPageSize();
        return before !== null && now.width === before.width && before.height - now.height >= KEYBOARD_MIN_HEIGHT;
    }, [before]);

    return { open: useSyncExternalStore(subscribe, isOpen, onServer), note };
}
