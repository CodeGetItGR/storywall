'use client';

import { useSyncExternalStore } from 'react';

import { getVisualViewportMetrics } from '@/lib/visualViewport';

// The gap between buttons floating at the screen's bottom and what covers it while typing (KAN-330).
export const DOCKED_BAR_GAP = 12;

function subscribe(onChange: () => void) {
    const viewport = window.visualViewport;
    // A docked bar comes and goes as a portal on body, and grows or shrinks with its tools.
    const added = new MutationObserver(onChange);
    added.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-docked', 'style'] });
    viewport?.addEventListener('resize', onChange);
    viewport?.addEventListener('scroll', onChange);
    window.addEventListener('resize', onChange);
    return () => {
        added.disconnect();
        viewport?.removeEventListener('resize', onChange);
        viewport?.removeEventListener('scroll', onChange);
        window.removeEventListener('resize', onChange);
    };
}

// px from the screen's bottom to the top of whatever covers it while typing: a text bar docked above the keyboard,
// or the keyboard itself. 0 when nothing does.
export function dockedBarClearance(): number {
    const viewport = window.visualViewport;
    const keyboard = viewport ? getVisualViewportMetrics(window.innerHeight, viewport, true).bottomInset : 0;
    let bar = 0;
    for (const element of document.querySelectorAll('[data-docked]')) {
        const { top, height } = element.getBoundingClientRect();
        if (height > 0) bar = Math.max(bar, window.innerHeight - top);
    }
    return Math.round(Math.max(keyboard, bar));
}

function serverSnapshot(): number {
    return 0;
}

// Where buttons fixed to the screen's bottom go while the host types on a phone: just above the docked bar.
export function useDockedBarClearance(): number {
    return useSyncExternalStore(subscribe, dockedBarClearance, serverSnapshot);
}
